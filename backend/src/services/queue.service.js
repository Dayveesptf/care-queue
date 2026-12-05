import QueueEntry from "../models/QueueEntry.js";
import QueueCounter from "../models/QueueCounter.js";
import Appointment from "../models/Appointment.js";
import { orderQueue, configuredStrategy, configuredAgingRate } from "./scheduling.service.js";

const DEFAULT_CONSULTATION_MINUTES = 15;

/** Order entries with the strategy configured in .env (QUEUE_STRATEGY). Returns a new array. */
export function sortQueue(entries, options = {}) {
  return orderQueue(entries, {
    strategy: configuredStrategy(),
    agingPointsPerMinute: configuredAgingRate(),
    ...options
  });
}

/**
 * Average real consultation length (minutes) for a doctor, from SERVED entries
 * in the last 30 days. Falls back to 15 minutes when there is no history.
 */
export async function averageConsultationMinutes(doctorId) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [row] = await QueueEntry.aggregate([
    { $match: { doctor: doctorId, status: "SERVED", startedAt: { $ne: null }, completedAt: { $gte: since } } },
    { $group: { _id: null, avgMs: { $avg: { $subtract: ["$completedAt", "$startedAt"] } }, count: { $sum: 1 } } }
  ]);
  if (!row || row.count < 3) return DEFAULT_CONSULTATION_MINUTES;
  // Clamp to a sensible range so one forgotten "complete" click cannot distort estimates.
  return Math.min(60, Math.max(3, Math.round(row.avgMs / 60000)));
}

function fail(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function nextQueueNumber(doctorId, queueDate) {
  try {
    const counter = await QueueCounter.findOneAndUpdate(
      { doctor: doctorId, queueDate },
      { $inc: { value: 1 }, $setOnInsert: { doctor: doctorId, queueDate } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return counter.value;
  } catch (error) {
    // A simultaneous first insert can hit the unique doctor/date index.
    if (error.code !== 11000) throw error;
    const counter = await QueueCounter.findOneAndUpdate(
      { doctor: doctorId, queueDate },
      { $inc: { value: 1 } },
      { new: true }
    );
    if (!counter) throw error;
    return counter.value;
  }
}

export async function createQueueEntry(appointmentId) {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw fail("Appointment not found", 404);
  if (["CANCELLED", "COMPLETED", "NO_SHOW"].includes(appointment.status)) {
    throw fail("This appointment is closed and cannot be checked in");
  }

  const existing = await QueueEntry.findOne({ appointment: appointmentId });
  if (existing) return existing;

  const now = new Date();
  // Use the server's local calendar date for the hospital's daily queue.
  const queueDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
  const queueNumber = await nextQueueNumber(appointment.doctor, queueDate);

  try {
    const entry = await QueueEntry.create({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: appointment.doctor,
      department: appointment.department,
      queueDate,
      queueNumber,
      priority: appointment.priority
    });
    appointment.status = "CHECKED_IN";
    await appointment.save();
    return entry;
  } catch (error) {
    // Avoid duplicate queue entries on repeat clicks or concurrent requests.
    if (error.code === 11000) {
      const duplicate = await QueueEntry.findOne({ appointment: appointmentId });
      if (duplicate) return duplicate;
    }
    throw error;
  }
}

export async function getOrderedQueue(filter) {
  const entries = await QueueEntry.find({
    ...filter,
    status: { $in: ["WAITING", "IN_CONSULTATION"] }
  })
    .populate("patient", "fullName phone")
    .populate("doctor", "fullName")
    .populate("department", "name");
  return sortQueue(entries);
}

/**
 * Position of one entry in its doctor's live queue for today, plus a wait estimate
 * based on the doctor's real average consultation time.
 */
export async function getQueuePosition(entry) {
  const waiting = await QueueEntry.find({
    doctor: entry.doctor._id || entry.doctor,
    queueDate: entry.queueDate,
    status: { $in: ["WAITING", "IN_CONSULTATION"] }
  });
  const inConsultation = waiting.filter((e) => e.status === "IN_CONSULTATION").length;
  const ordered = sortQueue(waiting.filter((e) => e.status === "WAITING"));
  const index = ordered.findIndex((e) => e._id.equals(entry._id));
  if (entry.status === "IN_CONSULTATION") return { patientsAhead: 0, estimatedWaitMinutes: 0 };
  if (index === -1) return { patientsAhead: 0, estimatedWaitMinutes: 0 };
  const avg = await averageConsultationMinutes(entry.doctor._id || entry.doctor);
  const patientsAhead = index + inConsultation;
  return { patientsAhead, estimatedWaitMinutes: patientsAhead * avg };
}
