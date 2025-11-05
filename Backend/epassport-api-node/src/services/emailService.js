// src/services/emailService.js (example)
import 'dotenv/config';
import sgMail from '@sendgrid/mail';

const key = process.env.SENDGRID_API_KEY || '';
if (!key.startsWith('SG.')) throw new Error('Bad SENDGRID_API_KEY');

sgMail.setApiKey(key);
const FROM = process.env.FROM_EMAIL; // verified sender

export async function sendOtpEmail(to, otp) {
  // SendGrid rejects if FROM is not a verified sender/domain
  return sgMail.send({
    to,
    from: FROM,
    subject: 'Your OTP Code',
    text: `Your OTP is ${otp}`,
  });
}
