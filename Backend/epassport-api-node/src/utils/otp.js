import crypto from "crypto";
import bcrypt from "bcryptjs";
import { config } from "../config/env.js";

export function generateOtpCode(digits = config.otp.digits) {
  const max = 10 ** digits;
  const code = (Math.floor(Math.random() * max)).toString().padStart(digits, "0");
  return code;
}

export async function hashOtp(code) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(code, salt);
}

export async function verifyOtpHash(code, hash) {
  return bcrypt.compare(code, hash);
}

export function ttlDate(minutes = config.otp.expMinutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export function maskTarget(target) {
  if (!target) return "";
  if (target.includes("@")) {
    const [u, d] = target.split("@");
    const m = u.slice(0, 2) + "****" + u.slice(-1);
    return `${m}@${d}`;
  }
  // phone
  return target.replace(/(\+?\d{2})(\d{3})(\d+)(\d{2})/, r => r.replace(/\d/g, "*"));
}
