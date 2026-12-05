import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || "20", 10) || 20));
  const filter = { recipient: req.user._id };
  if (req.query.unread === "true") filter.readAt = null;
  const [notifications, unreadCount, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    Notification.countDocuments(filter)
  ]);
  res.json({ notifications, unreadCount, page, pages: Math.ceil(total / limit), total });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }, { new: true }
  );
  if (!notification) return res.status(404).json({ message: "Notification not found or already read" });
  res.json({ notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } }
  );
  res.json({ message: "Unread notifications marked as read", modifiedCount: result.modifiedCount });
});
