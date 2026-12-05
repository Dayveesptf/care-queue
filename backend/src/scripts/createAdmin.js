import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running this script.");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) {
  console.error("For the initial administrator, use a password of at least 12 characters.");
  process.exit(1);
}
try {
  await mongoose.connect(process.env.MONGODB_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    console.error("That email already belongs to an account. No changes were made.");
    process.exitCode = 1;
  } else {
    const admin = await User.create({ fullName: ADMIN_NAME.trim(), email, password: ADMIN_PASSWORD, role: "ADMIN" });
    console.log(`Administrator created: ${admin.email}`);
  }
} catch (error) {
  console.error("Could not create administrator:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
