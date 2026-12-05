import Appointment from "../models/Appointment.js";
import QueueEntry from "../models/QueueEntry.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function dateRange(query) {
  const now = new Date();
  const end = query.end ? new Date(`${query.end}T23:59:59.999`) : new Date(now);
  const start = query.start ? new Date(`${query.start}T00:00:00.000`) : new Date(now);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    const error = new Error("Provide a valid date range. Start date must not be after end date.");
    error.statusCode = 400;
    throw error;
  }
  return { start, end };
}

export const getOperationalReport = asyncHandler(async (req, res) => {
  if (!["ADMIN", "RECEPTIONIST", "DOCTOR"].includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to view operational reports" });
  }

  const { start, end } = dateRange(req.query);
  const appointmentFilter = { scheduledAt: { $gte: start, $lte: end } };
  const queueFilter = { checkedInAt: { $gte: start, $lte: end } };

  // Doctors can only see records assigned to their own account.
  if (req.user.role === "DOCTOR") {
    appointmentFilter.doctor = req.user._id;
    queueFilter.doctor = req.user._id;
  }

  const [
    appointmentTotal,
    appointmentStatus,
    queueTotal,
    queueStatus,
    priorityBreakdown,
    servedEntries,
    patientTotal
  ] = await Promise.all([
    Appointment.countDocuments(appointmentFilter),
    Appointment.aggregate([
      { $match: appointmentFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    QueueEntry.countDocuments(queueFilter),
    QueueEntry.aggregate([
      { $match: queueFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    QueueEntry.aggregate([
      { $match: queueFilter },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    QueueEntry.find({ ...queueFilter, status: "SERVED", startedAt: { $exists: true }, completedAt: { $exists: true } })
      .select("startedAt completedAt"),
    req.user.role === "ADMIN" || req.user.role === "RECEPTIONIST"
      ? User.countDocuments({ role: "PATIENT", isActive: true })
      : Promise.resolve(null)
  ]);

  const durations = servedEntries
    .map(entry => (new Date(entry.completedAt) - new Date(entry.startedAt)) / 60000)
    .filter(minutes => Number.isFinite(minutes) && minutes >= 0);
  const averageConsultationMinutes = durations.length
    ? Math.round((durations.reduce((sum, value) => sum + value, 0) / durations.length) * 10) / 10
    : 0;

  res.json({
    report: {
      range: { start, end },
      appointmentTotal,
      appointmentStatus,
      queueTotal,
      queueStatus,
      priorityBreakdown,
      servedCount: queueStatus.find(item => item._id === "SERVED")?.count || 0,
      averageConsultationMinutes,
      measuredConsultations: durations.length,
      registeredPatients: patientTotal
    }
  });
});
