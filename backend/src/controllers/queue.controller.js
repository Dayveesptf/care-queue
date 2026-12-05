import QueueEntry from "../models/QueueEntry.js";
import Appointment from "../models/Appointment.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createQueueEntry, getOrderedQueue, getQueuePosition } from "../services/queue.service.js";
import { writeAudit } from "../services/audit.service.js";
import { notifyUser } from "../services/notification.service.js";

const PRIORITIES = ["EMERGENCY", "HIGH", "NORMAL"];

export const checkIn = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.appointmentId);
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  if (req.user.role === "PATIENT" && !appointment.patient.equals(req.user._id)) return res.status(403).json({ message: "This is not your appointment" });
  if (req.user.role === "DOCTOR") return res.status(403).json({ message: "Reception staff or the patient must check in this appointment" });
  const entry = await createQueueEntry(appointment._id);
  const populated = await QueueEntry.findById(entry._id).populate("patient", "fullName phone").populate("doctor", "fullName").populate("department", "name");
  await writeAudit(req, { action: "PATIENT_CHECKED_IN", entityType: "QueueEntry", entityId: entry._id, description: `Checked in appointment ${appointment._id}`, metadata: { appointmentId: String(appointment._id), queueNumber: entry.queueNumber } });
  await notifyUser(appointment.patient, { title: "You are checked in", message: `You have been added to the queue. Your queue number is ${entry.queueNumber}.`, type: "QUEUE", relatedEntityType: "QueueEntry", relatedEntityId: entry._id });
  res.status(201).json({ entry: populated });
});

export const getQueue = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "DOCTOR") filter.doctor = req.user._id;
  else {
    if (req.query.doctor) filter.doctor = req.query.doctor;
    if (req.query.department) filter.department = req.query.department;
  }
  const now = new Date();
  filter.queueDate = req.query.date || [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  const entries = await getOrderedQueue(filter);
  res.json({ entries });
});

export const getMyQueue = asyncHandler(async (req, res) => {
  const entries = await QueueEntry.find({ patient: req.user._id, status: { $in: ["WAITING", "IN_CONSULTATION"] } })
    .populate("doctor", "fullName").populate("department", "name").sort({ createdAt: -1 }).limit(20);
  // Position is computed against the doctor's whole queue (not just this patient's own entries)
  // using the configured scheduling strategy.
  const result = await Promise.all(entries.map(async (entry) => ({
    ...entry.toObject(),
    ...(await getQueuePosition(entry))
  })));
  res.json({ entries: result });
});

export const setQueueStatus = asyncHandler(async (req, res) => {
  const { status, priority, priorityNote } = req.body;
  const entry = await QueueEntry.findById(req.params.id);
  if (!entry) return res.status(404).json({ message: "Queue entry not found" });
  if (req.user.role === "DOCTOR" && !entry.doctor.equals(req.user._id)) return res.status(403).json({ message: "You can only manage your own queue" });

  if (priority !== undefined) {
    if (!["DOCTOR", "ADMIN"].includes(req.user.role)) return res.status(403).json({ message: "Only a doctor or administrator can assign queue priority" });
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: "Unsupported priority" });
    if (entry.status !== "WAITING") return res.status(400).json({ message: "Priority can only be changed while a patient is waiting" });
    const oldPriority = entry.priority;
    entry.priority = priority;
    await Appointment.findByIdAndUpdate(entry.appointment, { priority, priorityNote: typeof priorityNote === "string" ? priorityNote.trim().slice(0, 300) : "" });
    await writeAudit(req, { action: "QUEUE_PRIORITY_CHANGED", entityType: "QueueEntry", entityId: entry._id, description: `Changed queue priority from ${oldPriority} to ${priority}`, metadata: { oldPriority, priority } });
  }

  if (status !== undefined) {
    const transitions = { WAITING: ["IN_CONSULTATION", "SKIPPED"], IN_CONSULTATION: ["SERVED", "WAITING"], SKIPPED: ["WAITING"], SERVED: [] };
    if (!transitions[entry.status]?.includes(status)) return res.status(400).json({ message: `Cannot change queue status from ${entry.status} to ${status}` });
    if (status === "IN_CONSULTATION" && !["DOCTOR", "ADMIN"].includes(req.user.role)) return res.status(403).json({ message: "Only the assigned doctor or an administrator can start a consultation" });
    if (status === "SERVED" && !["DOCTOR", "ADMIN"].includes(req.user.role)) return res.status(403).json({ message: "Only the assigned doctor or an administrator can complete a consultation" });
    const oldStatus = entry.status;
    entry.status = status;
    if (status === "IN_CONSULTATION") entry.startedAt = new Date();
    if (status === "SERVED") {
      entry.completedAt = new Date();
      await Appointment.findByIdAndUpdate(entry.appointment, { status: "COMPLETED" });
    }
    if (status === "WAITING") { entry.startedAt = undefined; entry.completedAt = undefined; }
    await writeAudit(req, { action: "QUEUE_STATUS_CHANGED", entityType: "QueueEntry", entityId: entry._id, description: `Changed queue status from ${oldStatus} to ${status}`, metadata: { oldStatus, status } });
    const messages = {
      IN_CONSULTATION: ["Your consultation is starting", "Please proceed to the consultation room when called."],
      SERVED: ["Consultation completed", "Your queue visit has been marked as completed."],
      SKIPPED: ["Queue status updated", "Your queue entry was skipped. Please contact reception if you need assistance."],
      WAITING: ["Queue status updated", "Your queue entry is back in the waiting queue."]
    };
    const [title, message] = messages[status] || [];
    if (title) await notifyUser(entry.patient, { title, message, type: "QUEUE", relatedEntityType: "QueueEntry", relatedEntityId: entry._id });
  }
  await entry.save();
  const populated = await QueueEntry.findById(entry._id).populate("patient", "fullName phone").populate("doctor", "fullName").populate("department", "name");
  res.json({ entry: populated });
});
