// src/routes/otp.js
import { Router } from "express";
import Otp from "../models/Otp.js";
import { genCode, hash, isEmail, toE164, maskEmail, maskPhone } from "../utils/otp.js";
import "dotenv/config";
import sgMail from "@sendgrid/mail";
import twilio from "twilio";

const r = Router();

const TTL = Number(process.env.OTP_TTL_SECONDS || 300);
const LIMIT = Number(process.env.OTP_ATTEMPT_LIMIT || 5);
const RESEND_GAP = 20; // seconds

/* ----------------------------- SendGrid (Email) ----------------------------- */
const SENDGRID_KEY = process.env.SENDGRID_API_KEY || "";
if (!SENDGRID_KEY.startsWith("SG.")) {
  // Fail fast at boot so we don't get silent 401s later
  console.warn(
    "[OTP] WARN: SENDGRID_API_KEY not set or invalid (must start with 'SG.'). Email OTP will fail."
  );
}
sgMail.setApiKey(SENDGRID_KEY);

const FROM_EMAIL = process.env.FROM_EMAIL;
if (!FROM_EMAIL) {
  console.warn("[OTP] WARN: FROM_EMAIL is not set. Email OTP will fail.");
}

/* -------------------------------- Twilio SMS -------------------------------- */
const sms = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

/* --------------------------- Helpers: error mapping -------------------------- */
function mapSendGridError(err) {
  const msg = err?.response?.body?.errors?.[0]?.message || err?.message || "";
  if (/does not match a verified Sender Identity/i.test(msg)) {
    return {
      status: 400,
      error: "Email sender not verified. Verify FROM_EMAIL in SendGrid (Single Sender or Domain).",
    };
  }
  if (/invalid, expired, or revoked/i.test(msg) || /authorization/i.test(msg)) {
    return {
      status: 401,
      error: "Bad SendGrid API key. Regenerate with Mail Send: Full Access and update SENDGRID_API_KEY.",
    };
  }
  return { status: 500, error: "Failed to send OTP email." };
}

/* ------------------------ Send OTP to typed email ------------------------ */
r.post("/send-email", async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ error: "Valid email required" });

    const now = new Date();
    const code = genCode(6);
    const identifier = String(email).toLowerCase();
    const doc = await Otp.findOne({ identifier, channel: "email" });

    if (doc && (now - doc.lastSentAt) / 1000 < RESEND_GAP) {
      return res
        .status(429)
        .json({ error: "Please wait a few seconds before requesting another code" });
    }

    const expiresAt = new Date(Date.now() + TTL * 1000);

    await Otp.findOneAndUpdate(
      { identifier, channel: "email" },
      { codeHash: hash(code), expiresAt, attempts: 0, verified: false, lastSentAt: now },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // SendGrid email
    await sgMail.send({
      to: identifier,
      from: FROM_EMAIL, // MUST be a verified Single Sender or belong to an authenticated domain
      subject: `Your verification code: ${code}`,
      text: `Your code is ${code}. It expires in ${Math.round(TTL / 60)} minute(s).`,
      html: `<p>Your code is <b style="font-size:18px">${code}</b> (valid ${Math.round(
        TTL / 60
      )} minute(s)).</p>`,
    });

    res.json({ ok: true, to: maskEmail(identifier), ttl: TTL });
  } catch (e) {
    console.error("[OTP] Email send error:", e?.response?.body || e);
    const { status, error } = mapSendGridError(e);
    res.status(status).json({ error });
  }
});

/* ------------------------ Send OTP to typed mobile ------------------------ */
r.post("/send-sms", async (req, res) => {
  try {
    const { mobile } = req.body || {};
    const phone = toE164(mobile);
    if (!phone) return res.status(400).json({ error: "Valid phone required (e.g. +9477xxxxxxx)" });

    const now = new Date();
    const code = genCode(6);
    const doc = await Otp.findOne({ identifier: phone, channel: "sms" });

    if (doc && (now - doc.lastSentAt) / 1000 < RESEND_GAP) {
      return res
        .status(429)
        .json({ error: "Please wait a few seconds before requesting another code" });
    }

    const expiresAt = new Date(Date.now() + TTL * 1000);

    await Otp.findOneAndUpdate(
      { identifier: phone, channel: "sms" },
      { codeHash: hash(code), expiresAt, attempts: 0, verified: false, lastSentAt: now },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await sms.messages.create({
      from: process.env.TWILIO_FROM,
      to: phone,
      body: `ePassport code: ${code}. Valid ${Math.round(TTL / 60)} min.`,
    });

    res.json({ ok: true, to: maskPhone(phone), ttl: TTL });
  } catch (e) {
    console.error("[OTP] SMS send error:", e);
    res.status(500).json({ error: "Failed to send SMS OTP" });
  }
});

/* ------------------------------- Verify OTP ------------------------------- */
r.post("/verify", async (req, res) => {
  try {
    const { channel, email, mobile, code } = req.body || {};
    const id =
      channel === "sms" ? toE164(mobile) : String(email || "").toLowerCase();

    if (!id || !code) return res.status(400).json({ error: "Identifier and code required" });
    if (!["sms", "email"].includes(channel)) {
      return res.status(400).json({ error: "Invalid channel" });
    }

    const doc = await Otp.findOne({ identifier: id, channel });
    if (!doc) return res.status(400).json({ error: "No OTP requested" });
    if (doc.verified) return res.status(400).json({ error: "OTP already used" });
    if (doc.expiresAt < new Date()) return res.status(400).json({ error: "OTP expired" });
    if (doc.attempts >= LIMIT) return res.status(429).json({ error: "Too many attempts" });

    if (doc.codeHash !== hash(String(code).trim())) {
      doc.attempts += 1;
      await doc.save();
      return res.status(400).json({ error: "Incorrect code" });
    }

    doc.verified = true;
    await doc.save();


    res.json({ ok: true, verified: true });
  } catch (e) {
    console.error("[OTP] Verify error:", e);
    res.status(500).json({ error: "Verification failed" });
  }
});

export default r;
