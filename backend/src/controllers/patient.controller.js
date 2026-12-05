import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listPatients = asyncHandler(async (_req, res) => {
  const patients = await User.find({ role: "PATIENT" }).select("fullName email phone createdAt").sort({ createdAt: -1 });
  res.json({ patients });
});
