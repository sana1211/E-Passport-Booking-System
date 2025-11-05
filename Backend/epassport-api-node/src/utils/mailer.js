import nodemailer from "nodemailer";
import { config } from "../config/env.js";
import sgMail from "@sendgrid/mail";

let transporter = null;

export async function sendEmail(to, subject, html) {
  if (config.mail.sendgridKey) {
    sgMail.setApiKey(config.mail.sendgridKey);
    await sgMail.send({ to, from: config.mail.smtp.from, subject, html });
    return true;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.mail.smtp.host,
      port: config.mail.smtp.port,
      secure: config.mail.smtp.secure,
      auth: {
        user: config.mail.smtp.user,
        pass: config.mail.smtp.pass
      }
    });
  }

  await transporter.verify();
  await transporter.sendMail({
    from: config.mail.smtp.from,
    to,
    subject,
    html
  });
  return true;
}

export function emailTemplateOtp(appName, code, minutes) {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;padding:16px">
      <h2 style="margin:0 0 8px 0">${appName} verification code</h2>
      <p>Use the following One-Time Passcode (OTP) to verify your account:</p>
      <div style="font-size:28px;letter-spacing:6px;font-weight:bold;margin:16px 0">${code}</div>
      <p>This code expires in <strong>${minutes} minutes</strong>. Do not share it with anyone.</p>
      <p style="color:#666;font-size:12px">If you did not request this, you can ignore this email.</p>
    </div>
  `;
}
