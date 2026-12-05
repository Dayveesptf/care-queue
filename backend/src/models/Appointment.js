import mongoose from "mongoose";
const schema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  scheduledAt: { type: Date, required: true },
  reason: { type: String, trim: true, maxlength: 500 },
  status: { type: String, enum: ["BOOKED", "CHECKED_IN", "COMPLETED", "CANCELLED", "NO_SHOW"], default: "BOOKED" },
  priority: { type: String, enum: ["EMERGENCY", "HIGH", "NORMAL"], default: "NORMAL" },
  priorityNote: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });
schema.index({ doctor: 1, scheduledAt: 1 });
schema.index({ department: 1, scheduledAt: 1 });
export default mongoose.model("Appointment", schema);
