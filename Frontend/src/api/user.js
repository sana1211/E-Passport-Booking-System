// Frontend/src/api/user.js
import { api } from "./client"; // your existing helper that uses VITE_API_URL

export const getMe = () => api("/api/users/me");

export const updateMe = (payload) =>
  api("/api/users/me", { method: "PUT", body: payload });

export async function uploadAvatar(file) {
  const base = import.meta.env.VITE_API_URL || "";
  const auth = JSON.parse(localStorage.getItem("authUser") || "null");
  const token = auth?.token || auth?.accessToken || "";

  const fd = new FormData();
  fd.append("avatar", file);

  const res = await fetch(`${base}/api/users/me/avatar`, {
    method: "POST",
    body: fd,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Upload failed");
  return data; // { avatarUrl: "/uploads/..." }
}
