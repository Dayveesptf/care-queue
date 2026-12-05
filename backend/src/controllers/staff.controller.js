import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { writeAudit } from "../services/audit.service.js";

export const createStaffAccount = asyncHandler(async (req, res) => {
  const { fullName, email, password, phone, role } = req.body;
  const allowedRoles = ["DOCTOR", "RECEPTIONIST", "ADMIN"];
  if (!fullName?.trim() || !email?.trim() || !password || !role) return res.status(400).json({ message: "Full name, email, password and role are required" });
  if (!allowedRoles.includes(role)) return res.status(400).json({ message: "Invalid staff role" });
  if (password.length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters" });
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: "An account with this email already exists" });
  const user = await User.create({ fullName: fullName.trim(), email: normalizedEmail, password, phone, role });
  await writeAudit(req, { action: "STAFF_ACCOUNT_CREATED", entityType: "User", entityId: user._id, description: `Created ${role.toLowerCase()} account for ${user.fullName}`, metadata: { role } });
  res.status(201).json({ user: { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role } });
});

export const listStaff = asyncHandler(async (_req, res) => {
  const staff = await User.find({ role: { $in: ["DOCTOR", "RECEPTIONIST", "ADMIN"] } }).select("fullName email phone role isActive createdAt").sort({ role: 1, fullName: 1 });
  res.json({ staff });
});

export const updateStaffStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== "boolean") return res.status(400).json({ message: "isActive must be true or false" });
  const staff = await User.findOne({ _id: req.params.id, role: { $in: ["DOCTOR", "RECEPTIONIST", "ADMIN"] } });
  if (!staff) return res.status(404).json({ message: "Staff account not found" });
  if (staff._id.equals(req.user._id) && !isActive) return res.status(400).json({ message: "You cannot deactivate your own account" });
  const previous = staff.isActive;
  staff.isActive = isActive;
  await staff.save();
  await writeAudit(req, { action: "STAFF_STATUS_CHANGED", entityType: "User", entityId: staff._id, description: `${staff.fullName} account ${isActive ? "activated" : "deactivated"}`, metadata: { previous, isActive } });
  res.json({ user: { id: staff._id, fullName: staff.fullName, email: staff.email, role: staff.role, isActive: staff.isActive } });
});
