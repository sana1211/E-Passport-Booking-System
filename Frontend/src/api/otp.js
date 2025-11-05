// frontend/src/api/otp.js
export async function requestOtp({ email, phone }) {
  const res = await fetch("/api/otp/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, phone }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Failed to send OTP");
  return data;
}

export async function verifyOtp({ email, phone, code }) {
  const res = await fetch("/api/otp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, phone, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Failed to verify OTP");
  return data;
}
