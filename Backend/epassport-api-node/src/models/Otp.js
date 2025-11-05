import mongoose from "mongoose";

const OtpSchema = new mongoose.Schema({
  identifier: { type: String, required: true },      // the email or phone they typed
  channel:    { type: String, enum: ["email","sms"], required: true },
  codeHash:   { type: String, required: true },      // sha256(code+pepper)
  expiresAt:  { type: Date, required: true, index: 1 },
  attempts:   { type: Number, default: 0 },
  lastSentAt: { type: Date, default: Date.now },
  verified:   { type: Boolean, default: false }
}, { timestamps: true });

OtpSchema.index({ identifier: 1, channel: 1 }, { unique: true });

export default mongoose.model("Otp", OtpSchema);
