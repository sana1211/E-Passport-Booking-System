import { Router } from "express";
import { config } from "../config/env.js";
import { issueOtp } from "../services/otpService.js";
import { sendEmail, emailTemplateOtp } from "../utils/mailer.js";
import { sendSms, smsTemplateOtp } from "../utils/sms.js";

const router = Router();

// POST /api/otp/debug/send-to-owner
router.post("/send-to-owner", async (req, res) => {
  try {
    const out = {};
    if (config.mail.smtp.user || config.mail.sendgridKey) {
      const { code } = await issueOtp({ target: process.env.OWNER_EMAIL, channel: "email" });
      await sendEmail(process.env.OWNER_EMAIL, `${config.appName} verification code`, emailTemplateOtp(config.appName, code, config.otp.expMinutes));
      out.email = { to: process.env.OWNER_EMAIL };
    }
    if (process.env.OWNER_PHONE) {
      const { code } = await issueOtp({ target: process.env.OWNER_PHONE, channel: "sms" });
      await sendSms(process.env.OWNER_PHONE, smsTemplateOtp(config.appName, code, config.otp.expMinutes));
      out.sms = { to: process.env.OWNER_PHONE };
    }
    res.json({ ok: true, message: "OTP dispatched to owner targets", ...out });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

export default router;
