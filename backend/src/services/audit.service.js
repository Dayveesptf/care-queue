import AuditLog from "../models/AuditLog.js";

export async function writeAudit(req, { action, entityType, entityId, description, metadata = {} }) {
  try {
    if (!req.user?._id) return;
    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      action, entityType, entityId: entityId ? String(entityId) : undefined,
      description: String(description).slice(0, 500),
      metadata,
      ipAddress: req.ip
    });
  } catch (error) {
    // Audit failure should be visible in server logs but must not undo the primary operation.
    console.error("Audit log write failed:", error.message);
  }
}
