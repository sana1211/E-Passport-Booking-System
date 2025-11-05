import twilio from "twilio";
import { config } from "../config/env.js";

let client = null;
function getClient() {
  if (!client) {
    client = twilio(config.sms.twilio.sid, config.sms.twilio.token);
  }
  return client;
}

export async function sendSms(to, body) {
  const c = getClient();
  const msg = await c.messages.create({
    to,
    from: config.sms.twilio.from,
    body
  });
  return msg.sid;
}

export function smsTemplateOtp(appName, code, minutes) {
  return `${appName} code ${code}. Expires in ${minutes} minutes. Do not share.`;
}
