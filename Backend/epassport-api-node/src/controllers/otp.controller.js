// Backend/epassport-api-node/src/controllers/otp.controller.js
import { config } from "../config/env.js";
import { issueOtp, verifyOtp } from "../services/otpService.js";
import { emailTemplateOtp, sendEmail } from "../utils/mailer.js";
import { sendSms, smsTemplateOtp } from "../utils/sms.js";
import { maskTarget } from "../utils/otp.js";

/* ------------------------ helpers ------------------------ */
function ok(res, data) {
  return res.json({ ok: true, ...data });
}
function fail(res, status, message) {
  return res.status(status).json({ ok: false, error: message });
}

/** Normalize Sri Lankan numbers to E.164: +94XXXXXXXXX */
function toE164LK(input) {
  if (!input) return "";
  const digits = String(input).replace(/\D/g, "");
  if (/^0\d{9}$/.test(digits)) return `+94${digits.slice(1)}`;
  if (/^94\d{9}$/.test(digits)) return `+${digits}`;
  if (/^\+94\d{9}$/.test(input)) return input.trim();
  return input.trim();
}

/** Friendly error mapping for common SMTP/Twilio failures */
function mapDeliveryError(err) {
  const msg = String(err?.message || err || "");
  if (msg.includes("535-5.7.8") || /BadCredentials/i.test(msg)) {
    return "Email sending failed: Gmail rejected the credentials. Use a 16-char Gmail App Password in SMTP_PASS.";
  }
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT/.test(msg)) {
    return "Email sending failed: cannot reach smtp.gmail.com:465 from this machine.";
  }
  if (/Twilio|Authenticate|401|403/.test(msg)) {
    return "SMS sending failed: check TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM and LK geo-permission.";
  }
  return err?.message || "Delivery failed";
}

/* -------------------- request OTP ----------------------- */
export async function requestOtp(req, res) {
  try {
    let { email, phone } = req.body || {};
    const userId = req.user?._id;

    if (!email && !phone) return fail(res, 400, "Email or phone is required.");

    const out = { email: null, phone: null };

    // EMAIL
    if (email) {
      const cleanEmail = String(email).trim().toLowerCase();
      const { code } = await issueOtp({
        target: cleanEmail,
        channel: "email",
        userId,
      });

      const html = emailTemplateOtp(config.appName, code, config.otp.expMinutes);
      try {
        await sendEmail(cleanEmail, `${config.appName} verification code`, html);
      } catch (err) {
        return fail(res, 502, mapDeliveryError(err));
      }

      out.email = { sentTo: maskTarget(cleanEmail) };
    }

    // SMS
    if (phone) {
      const phoneE164 = toE164LK(phone);
      const { code } = await issueOtp({
        target: phoneE164,
        channel: "sms",
        userId,
      });

      const body = smsTemplateOtp(config.appName, code, config.otp.expMinutes);
      try {
        await sendSms(phoneE164, body);
      } catch (err) {
        return fail(res, 502, mapDeliveryError(err));
      }

      out.phone = { sentTo: phoneE164 };
    }

    // Do NOT include the OTP in the response
    return ok(res, { message: "OTP sent", ...out });
  } catch (e) {
    const status = e.status || 500;
    return fail(res, status, e.message || "Failed to send OTP");
  }
}

/* -------------------- verify OTP ------------------------ */
export async function verifyOtpController(req, res) {
  try {
    const { email, phone, code } = req.body || {};
    if (!code) return fail(res, 400, "Code is required.");

    let target = "";
    let channel = "";

    if (email) {
      target = String(email).trim().toLowerCase();
      channel = "email";
    } else if (phone) {
      target = toE164LK(phone);
      channel = "sms";
    } else {
      return fail(res, 400, "Email or phone is required.");
    }

    await verifyOtp({ target, channel, code: String(code).trim() });

    // (Optional) mark user verified here if you attach req.user
    // if (req.user) { ... }

    return res.json({ ok: true, message: `${channel.toUpperCase()} verified` });
  } catch (e) {
    const status = e.status || 500;
    return fail(res, status, e.message || "Verification failed");
  }
}
