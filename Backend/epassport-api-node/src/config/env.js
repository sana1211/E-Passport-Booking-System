import dotenv from "dotenv";
dotenv.config();

export const config = {
  appName: process.env.APP_NAME || "App",
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),

  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/app",

  otp: {
    digits: parseInt(process.env.OTP_DIGITS || "6", 10),
    expMinutes: parseInt(process.env.OTP_EXP_MINUTES || "10", 10),
    resendWindowSeconds: parseInt(process.env.OTP_RESEND_WINDOW_SECONDS || "60", 10),
    maxPerHour: parseInt(process.env.OTP_MAX_PER_HOUR || "5", 10),
  },

  mail: {
    smtp: {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
      secure: (process.env.SMTP_SECURE || "false").toLowerCase() === "true",
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from: process.env.MAIL_FROM || `"${process.env.APP_NAME || "App"}" <no-reply@example.com>`,
    },
    sendgridKey: process.env.SENDGRID_API_KEY,
  },

  sms: {
    twilio: {
      sid: process.env.TWILIO_ACCOUNT_SID,
      token: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_FROM,
    }
  }
};
