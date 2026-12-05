import mongoose from "mongoose";
const schema = new mongoose.Schema({
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  queueDate: { type: String, required: true },
  queueNumber: { type: Number, required: true },
  priority: { type: String, enum: ["EMERGENCY", "HIGH", "NORMAL"], default: "NORMAL" },
  status: { type: String, enum: ["WAITING", "IN_CONSULTATION", "SERVED", "SKIPPED"], default: "WAITING" },
  checkedInAt: { type: Date, default: Date.now },
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });
schema.index({ doctor: 1, queueDate: 1, status: 1, priority: 1, checkedInAt: 1 });
export default mongoose.model("QueueEntry", schema);
