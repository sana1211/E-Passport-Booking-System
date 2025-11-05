// frontend/src/flows/passportFlows.js
import { api } from "../api/authed";

/* ----------------------------- small utils ----------------------------- */

function nowISO() {
  return new Date().toISOString();
}

function uid() {
  return (
    (crypto?.randomUUID?.() || Math.random().toString(36).slice(2)) +
    Math.random().toString(36).slice(2, 6)
  );
}

function makeRef(prefix) {
  return `${prefix}-${uid().slice(0, 8)}`;
}

function readLS(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function writeLS(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota/permission issues
  }
}

/** Pull current user details from local storage (auth + profile) */
/** Pull current user details from local storage (auth + profile) */
export function getCurrentUser() {
  let auth = null;
  let profile = null;

  try {
    const raw = localStorage.getItem("authUser");
    auth = raw ? JSON.parse(raw) : null;
  } catch (e) {
    // corrupted or non-JSON value — ignore & clear
    console.warn("[getCurrentUser] bad authUser in localStorage:", e);
    try {
      localStorage.removeItem("authUser");
    } catch (err) {
      // ignore cleanup error
      console.error("Failed to remove bad authUser:", err);
    }
    auth = null;
  }

  try {
    const raw = localStorage.getItem("profile");
    profile = raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("[getCurrentUser] bad profile in localStorage:", e);
    try {
      localStorage.removeItem("profile");
    } catch (err) {
      // ignore cleanup error
      console.error("Failed to remove bad profile:", err);
    }
    profile = null;
  }

  const email =
    profile?.email ||
    auth?.user?.email ||
    auth?.email ||
    "";

  const name =
    profile?.username ||
    profile?.fullName ||
    auth?.user?.name ||
    auth?.name ||
    (email ? email.split("@")[0] : "");

  const token = auth?.token || auth?.accessToken || null;
  const id =
    auth?.user?._id ||
    auth?.user?.id ||
    auth?.id ||
    null;

  return { token, email, name, id, raw: { auth, profile } };
}

/* ------------------------------ API calls ------------------------------ */

/** Apply – Step 7 “Submit” */
export async function submitNewApplication(payload) {
  try {
    const res = await api.post("/api/applications", payload);
    return res;
  } catch {
    // ---- Local fallback (offline/dev) ----
    const list = readLS("applications");
    const id = uid();
    const ref = makeRef("APP");
    const item = {
      ...payload,
      id,
      ref,
      source: "local-fallback",
      submittedAt: nowISO(),
      createdAt: nowISO(),
    };
    list.push(item);
    writeLS("applications", list);
    return { ok: true, id, ref, createdAt: item.createdAt };
  }
}

/** Book Appointment – confirm button */
export async function bookAppointment(params) {
  const user = getCurrentUser();
  const defaults = {};

  if (user.email && !params?.email) defaults.email = user.email;
  if (user.name && !params?.fullName) defaults.fullName = user.name;

  const body = { ...defaults, ...params };

  try {
    const res = await api.post("/api/appointments", body);
    return res;
  } catch {
    // ---- Local fallback ----
    const list = readLS("appointments");
    const id = uid();
    const ref = makeRef("APT");

    const officeName = body.center || "Head Office — Battaramulla";
    const officeId = (officeName || "").toLowerCase().replace(/\s+/g, "-");

    const item = {
      id,
      ref,
      createdAt: nowISO(),
      officeId,
      officeName,
      date: body.date,
      time: body.time,
      purpose: body.purpose || "biometric",
      linkedApplicationId: body.linkedApplicationId || null,
      email: body.email || user.email || "",
      fullName: body.fullName || user.name || "",
      mobile: body.mobile || "",
      notes: body.notes || "",
      status: "Booked",
      source: "local-fallback",
    };

    list.push(item);
    writeLS("appointments", list);
    return { ok: true, id, ref, createdAt: item.createdAt };
  }
}

/** Renew Passport – final submit */
export async function submitRenewal(payload) {
  try {
    const res = await api.post("/api/renewals", payload);
    return res;
  } catch {
    // ---- Local fallback ----
    const list = readLS("renewals");
    const id = uid();
    const ref = makeRef("REN");
    const item = {
      ...payload,
      id,
      ref,
      createdAt: nowISO(),
      source: "local-fallback",
    };
    list.push(item);
    writeLS("renewals", list);
    return { ok: true, id, ref, createdAt: item.createdAt };
  }
}
