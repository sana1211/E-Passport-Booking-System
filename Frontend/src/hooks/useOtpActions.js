import { useState } from "react";
import { sendEmailOtp, sendSmsOtp, verifyOtp } from "../api/otp";

/**
 * useOtpActions
 * Returns handlers + state so your page can wire buttons without UI changes.
 *
 * Params:
 *  - getEmail(): string
 *  - getMobile(): string
 *  - getOtp(): string
 *  - onVerified(): void
 */
export function useOtpActions({ getEmail, getMobile, getOtp, onVerified } = {}) {
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSendEmail() {
    const email = getEmail?.();
    setMsg("");
    setLoading(true);
    try {
      const r = await sendEmailOtp(email);
      setMsg(`Email OTP sent to ${r.to}. Expires in ${Math.round(r.ttl / 60)} min.`);
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendSms() {
    const mobile = getMobile?.();
    setMsg("");
    setLoading(true);
    try {
      const r = await sendSmsOtp(mobile);
      setMsg(`SMS OTP sent to ${r.to}. Expires in ${Math.round(r.ttl / 60)} min.`);
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(preferredChannel = "email") {
    const email = getEmail?.();
    const mobile = getMobile?.();
    const code = getOtp?.();
    setMsg("");
    setLoading(true);
    try {
      const r = await verifyOtp({ channel: preferredChannel, email, mobile, code });
      if (r.ok) {
        setMsg("✅ Verified");
        onVerified?.();
      }
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  return { handleSendEmail, handleSendSms, handleVerify, loading, msg, setMsg };
}
