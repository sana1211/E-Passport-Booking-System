import mongoose from "mongoose";

const AppointmentSchema = new mongoose.Schema({
  user: { type: mongoose.Types.ObjectId, ref: "User", index: true },
  purpose: { type: String, default: "passport" }, // "biometric" / "passport"
  center: String,
  date: String,   // "2025-11-28"
  time: String,   // "10:00 AM"
  status: { type: String, default: "booked", enum: ["booked","completed","cancelled"] },
  linkedApplicationId: { type: mongoose.Types.ObjectId, ref: "Application" }
}, { timestamps: true });

export default mongoose.model("Appointment", AppointmentSchema);
