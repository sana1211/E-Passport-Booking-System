import mongoose from "mongoose";

const RenewalSchema = new mongoose.Schema({
  user: { type: mongoose.Types.ObjectId, ref: "User", index: true },
  ref: { type: String, index: true },
  email: String,
  fullName: String,
  mobile: String,

  oldPassportNo: String,
  expiryDate: String,

  reason: String,      // "Expired", "Lost", "Damaged"...
  deliveryMode: String,
  pickupCenter: String,

  appointment: {
    center: String,
    date: String,
    time: String,
  },

  docs: [{ kind:String, url:String }],
  status: { type: String, default: "submitted", enum: ["submitted","under review","ready","rejected"] }
}, { timestamps: true });

export default mongoose.model("Renewal", RenewalSchema);
