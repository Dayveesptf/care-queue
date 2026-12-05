import Notification from "../models/Notification.js";

export async function notifyUser(recipient, { title, message, type = "SYSTEM", relatedEntityType, relatedEntityId }) {
  if (!recipient) return;
  try {
    await Notification.create({ recipient, title, message, type, relatedEntityType, relatedEntityId: relatedEntityId ? String(relatedEntityId) : undefined });
  } catch (error) {
    console.error("Notification write failed:", error.message);
  }
}
