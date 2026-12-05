import Department from "../models/Department.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listDepartments = asyncHandler(async (_req, res) => {
  res.json({ departments: await Department.find({ isActive: true }).sort({ name: 1 }) });
});
export const createDepartment = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: "Department name is required" });
  res.status(201).json({ department: await Department.create({ name, description }) });
});
export const listDoctors = asyncHandler(async (_req, res) => {
  const doctors = await User.find({ role: "DOCTOR", isActive: true }).select("fullName email");
  res.json({ doctors });
});
