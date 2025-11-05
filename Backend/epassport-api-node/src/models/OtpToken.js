import mongoose from "mongoose";

const OtpTokenSchema = new mongoose.Schema({
  target: { type: String, required: true, index: true }, // email or phone (+94...)
  channel: { type: String, enum: ["email", "sms"], required: true },
  purpose: { type: String, enum: ["contact_verification"], default: "contact_verification" },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: true },
  requestedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now, expires: 3600 }, // auto-clean after 1h
}, { versionKey: false });

OtpTokenSchema.index({ target: 1, channel: 1, purpose: 1 });

export const OtpToken = mongoose.model("OtpToken", OtpTokenSchema);
