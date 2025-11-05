import { OtpToken } from "../models/OtpToken.js";
import { config } from "../config/env.js";
import { generateOtpCode, hashOtp, verifyOtpHash, ttlDate } from "../utils/otp.js";

export async function canSend(target, channel) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const count = await OtpToken.countDocuments({
    target, channel, createdAt: { $gte: oneHourAgo }
  });
  return count < config.otp.maxPerHour;
}

export async function recentUnexpired(target, channel) {
  return OtpToken.findOne({
    target, channel, expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 });
}

export async function issueOtp({ target, channel, userId }) {
  if (!(await canSend(target, channel))) {
    const err = new Error("Too many OTPs requested. Try again later.");
    err.status = 429;
    throw err;
  }

  const code = generateOtpCode();
  const codeHash = await hashOtp(code);

  const token = await OtpToken.create({
    target,
    channel,
    codeHash,
    expiresAt: ttlDate(),
    requestedByUserId: userId || null
  });

  return { code, token };
}

export async function verifyOtp({ target, channel, code }) {
  const token = await OtpToken.findOne({
    target, channel, expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 });

  if (!token) {
    const err = new Error("OTP expired or not found.");
    err.status = 400;
    throw err;
  }

  if (token.attempts >= 5) {
    const err = new Error("Too many attempts. Request a new code.");
    err.status = 429;
    throw err;
  }

  const match = await verifyOtpHash(code, token.codeHash);
  token.attempts += 1;
  await token.save();

  if (!match) {
    const err = new Error("Invalid code.");
    err.status = 400;
    throw err;
  }

  await OtpToken.deleteMany({ target, channel }); // burn all active for this target
  return true;
}
