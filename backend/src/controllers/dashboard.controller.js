import Appointment from "../models/Appointment.js";
import QueueEntry from "../models/QueueEntry.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const appointmentFilter = {};
  const queueFilter = { queueDate: new Date().toISOString().slice(0, 10) };
  if (req.user.role === "PATIENT") { appointmentFilter.patient = req.user._id; queueFilter.patient = req.user._id; }
  if (req.user.role === "DOCTOR") {
    appointmentFilter.doctor = req.user._id;
    queueFilter.doctor = req.user._id;
  }
  const [totalAppointments, todayAppointments, waiting, inConsultation, totalPatients, todayServed] = await Promise.all([
    Appointment.countDocuments(appointmentFilter),
    Appointment.countDocuments({ ...appointmentFilter, scheduledAt: { $gte: start, $lt: end } }),
    QueueEntry.countDocuments({ ...queueFilter, status: "WAITING" }),
    QueueEntry.countDocuments({ ...queueFilter, status: "IN_CONSULTATION" }),
    ["ADMIN", "RECEPTIONIST"].includes(req.user.role) ? User.countDocuments({ role: "PATIENT", isActive: true }) : Promise.resolve(null),
    QueueEntry.countDocuments({ ...queueFilter, status: "SERVED" })
  ]);
  res.json({ summary: { totalAppointments, todayAppointments, waiting, inConsultation, totalPatients, todayServed } });
});
