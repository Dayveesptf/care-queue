import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import Department from "../models/Department.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { writeAudit } from "../services/audit.service.js";
import { notifyUser } from "../services/notification.service.js";

const STAFF_ROLES = ["DOCTOR", "RECEPTIONIST", "ADMIN"];
const SLOT_MINUTES = 30;

export const createAppointment = asyncHandler(async (req, res) => {
  const { doctor, department, scheduledAt, reason, patientId, priority, priorityNote } = req.body;
  if (!doctor || !department || !scheduledAt) return res.status(400).json({ message: "Doctor, department and appointment date are required" });
  const doctorExists = await User.findOne({ _id: doctor, role: "DOCTOR", isActive: true });
  const departmentExists = await Department.findOne({ _id: department, isActive: true });
  if (!doctorExists || !departmentExists) return res.status(400).json({ message: "Select a valid doctor and department" });

  let patient = req.user._id;
  if (STAFF_ROLES.includes(req.user.role) && !patientId) return res.status(400).json({ message: "Select a patient when creating an appointment for someone else" });
  if (STAFF_ROLES.includes(req.user.role) && patientId) {
    const patientExists = await User.findOne({ _id: patientId, role: "PATIENT", isActive: true });
    if (!patientExists) return res.status(400).json({ message: "Select a valid patient" });
    patient = patientExists._id;
  }
  if (req.user.role === "DOCTOR") return res.status(403).json({ message: "Doctors cannot create appointments from this screen" });

  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime()) || date <= new Date()) return res.status(400).json({ message: "Appointment must be scheduled for a future date" });
  if (![0, 30].includes(date.getMinutes()) || date.getSeconds() !== 0 || date.getMilliseconds() !== 0) {
    return res.status(400).json({ message: "Choose an appointment time on the hour or half-hour" });
  }
  const slotStart = new Date(date.getTime() - SLOT_MINUTES * 60000);
  const slotEnd = new Date(date.getTime() + SLOT_MINUTES * 60000);
  const conflicting = await Appointment.findOne({ doctor, status: { $in: ["BOOKED", "CHECKED_IN"] }, scheduledAt: { $gt: slotStart, $lt: slotEnd } });
  if (conflicting) return res.status(409).json({ message: "This doctor already has an appointment in that time slot. Please choose another time." });

  const permittedPriority = req.user.role === "ADMIN" && ["EMERGENCY", "HIGH", "NORMAL"].includes(priority) ? priority : "NORMAL";
  const appointment = await Appointment.create({
    patient, doctor, department, scheduledAt: date,
    reason: typeof reason === "string" ? reason.trim().slice(0, 500) : "",
    priority: permittedPriority,
    priorityNote: req.user.role === "ADMIN" ? String(priorityNote || "").trim().slice(0, 300) : "",
    createdBy: req.user._id
  });
  await writeAudit(req, { action: "APPOINTMENT_CREATED", entityType: "Appointment", entityId: appointment._id, description: `Created an appointment for ${date.toISOString()}`, metadata: { patientId: String(patient), doctorId: String(doctor), departmentId: String(department) } });
  await notifyUser(patient, { title: "Appointment booked", message: `Your appointment has been booked for ${date.toLocaleString()}.`, type: "APPOINTMENT", relatedEntityType: "Appointment", relatedEntityId: appointment._id });
  res.status(201).json({ appointment });
});

export const listAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "PATIENT") filter.patient = req.user._id;
  if (req.user.role === "DOCTOR") filter.doctor = req.user._id;
  if (req.query.patient && STAFF_ROLES.includes(req.user.role)) filter.patient = req.query.patient;
  if (req.query.doctor && req.user.role !== "DOCTOR") filter.doctor = req.query.doctor;
  if (req.query.date) {
    const start = new Date(`${req.query.date}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime())) return res.status(400).json({ message: "Invalid date filter" });
    const end = new Date(start); end.setUTCDate(end.getUTCDate() + 1);
    filter.scheduledAt = { $gte: start, $lt: end };
  }
  if (req.query.status) filter.status = req.query.status;
  const appointments = await Appointment.find(filter).populate("patient", "fullName email phone").populate("doctor", "fullName").populate("department", "name").sort({ scheduledAt: 1 });
  res.json({ appointments });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = req.user.role === "PATIENT" ? ["CANCELLED"] : ["CANCELLED", "COMPLETED", "NO_SHOW"];
  if (!allowed.includes(status)) return res.status(400).json({ message: "Unsupported appointment status" });
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  if (req.user.role === "PATIENT" && !appointment.patient.equals(req.user._id)) return res.status(403).json({ message: "You cannot update this appointment" });
  if (req.user.role === "DOCTOR" && !appointment.doctor.equals(req.user._id)) return res.status(403).json({ message: "You can only update your own patients' appointments" });
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appointment.status)) return res.status(400).json({ message: "This appointment is already closed" });
  const previousStatus = appointment.status;
  appointment.status = status;
  await appointment.save();
  await writeAudit(req, { action: "APPOINTMENT_STATUS_CHANGED", entityType: "Appointment", entityId: appointment._id, description: `Changed appointment status from ${previousStatus} to ${status}`, metadata: { previousStatus, status } });
  await notifyUser(appointment.patient, { title: "Appointment update", message: `Your appointment status is now ${status.replace("_", " ").toLowerCase()}.`, type: "APPOINTMENT", relatedEntityType: "Appointment", relatedEntityId: appointment._id });
  res.json({ appointment });
});
