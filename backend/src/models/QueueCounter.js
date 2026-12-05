import mongoose from "mongoose";

const schema = new mongoose.Schema({
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  queueDate: { type: String, required: true },
  value: { type: Number, default: 0 }
}, { timestamps: true });
schema.index({ doctor: 1, queueDate: 1 }, { unique: true });
export default mongoose.model("QueueCounter", schema);
