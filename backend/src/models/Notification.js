import mongoose from "mongoose";

const schema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 500 },
  type: { type: String, enum: ["APPOINTMENT", "QUEUE", "SYSTEM"], default: "SYSTEM" },
  relatedEntityType: String,
  relatedEntityId: String,
  readAt: Date
}, { timestamps: true });

schema.index({ recipient: 1, createdAt: -1 });
export default mongoose.model("Notification", schema);
