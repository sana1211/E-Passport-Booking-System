import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema({
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ["card", "cash", "bank", "online"], default: "card" },
  status: { type: String, enum: ["pending", "success", "failed"], default: "pending" },
  txnRef: String
}, { timestamps: true });

export default mongoose.model("Payment", PaymentSchema);
