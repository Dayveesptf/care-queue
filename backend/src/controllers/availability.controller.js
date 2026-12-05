import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import Department from "../models/Department.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const SLOT_MINUTES = 30;
const OPEN_HOUR = 8;
const CLOSE_HOUR = 17;

export const getDoctorAvailability = asyncHandler(async (req, res) => {
  const { doctor, date } = req.query;
  if (!doctor || !date) return res.status(400).json({ message: "Doctor and date are required" });

  const doctorExists = await User.findOne({ _id: doctor, role: "DOCTOR", isActive: true });
  if (!doctorExists) return res.status(404).json({ message: "Active doctor not found" });

  const selectedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(selectedDate.getTime())) return res.status(400).json({ message: "Invalid date" });

  const dayStart = new Date(selectedDate);
  const dayEnd = new Date(selectedDate);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const booked = await Appointment.find({
    doctor,
    scheduledAt: { $gte: dayStart, $lt: dayEnd },
    status: { $in: ["BOOKED", "CHECKED_IN"] }
  }).select("scheduledAt");

  const occupied = new Set(booked.map(item => new Date(item.scheduledAt).getTime()));
  const slots = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    for (const minute of [0, 30]) {
      const slot = new Date(selectedDate);
      slot.setHours(hour, minute, 0, 0);
      if (slot <= new Date()) continue;
      slots.push({
        time: slot.toISOString(),
        available: !occupied.has(slot.getTime()),
        label: slot.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      });
    }
  }

  res.json({
    doctor: { id: doctorExists._id, fullName: doctorExists.fullName },
    date,
    slotDurationMinutes: SLOT_MINUTES,
    workingHours: { start: "08:00", end: "17:00" },
    slots
  });
});
