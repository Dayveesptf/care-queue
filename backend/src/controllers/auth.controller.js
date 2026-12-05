import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeEmail, isValidEmail, validatePassword, cleanText } from "../utils/validation.js";

const signToken = (user) => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw Object.assign(new Error("Server authentication is not configured securely"), { statusCode: 500 });
  }
  return jwt.sign(
    { sub: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d", algorithm: "HS256" }
  );
};

const publicUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role
});

export const register = asyncHandler(async (req, res) => {
  const fullName = cleanText(req.body?.fullName, 100);
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  const phone = cleanText(req.body?.phone, 30);

  if (!fullName || !email || !password) {
    return res.status(400).json({ message: "Full name, email and password are required" });
  }
  if (!isValidEmail(email)) return res.status(400).json({ message: "Enter a valid email address" });
  const passwordError = validatePassword(password);
  if (passwordError) return res.status(400).json({ message: passwordError });
  if (await User.exists({ email })) return res.status(409).json({ message: "An account with this email already exists" });

  const user = await User.create({ fullName, email, password, phone, role: "PATIENT" });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== "string" || password.length > 128) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const user = await User.findOne({ email }).select("+password");
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});
