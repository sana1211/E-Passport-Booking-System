import "dotenv/config";
import nodemailer from "nodemailer";

async function main() {
  console.log("SMTP_USER:", process.env.SMTP_USER);
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || "true") === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await t.verify(); // verifies connection & credentials
  console.log("Transport verified.");

  const info = await t.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: process.env.SMTP_USER, // send to yourself
    subject: "SMTP test",
    text: "Hello from your Node server via Gmail SMTP.",
  });
  console.log("Sent:", info.messageId);
}

main().catch((e) => {
  console.error("SMTP test failed:", e.message);
  process.exit(1);
});
