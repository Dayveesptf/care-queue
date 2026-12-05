import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(500).json({ message: "Authentication service is not configured" });
  }

  const header = req.headers.authorization || "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(header);
  if (!match) return res.status(401).json({ message: "Authentication required" });

  try {
    const payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
    if (!payload.sub) return res.status(401).json({ message: "Invalid or expired token" });
    const user = await User.findById(payload.sub).select("-password");
    if (!user || !user.isActive) return res.status(401).json({ message: "Account unavailable" });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to perform this action" });
  }
  return next();
};
