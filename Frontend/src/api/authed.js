// Frontend/src/api/authed.js

// Prefer .env value; fallback to local backend
export const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

/** Read token from localStorage.authUser (supports {token} or {accessToken}) */
export function getToken() {
  try {
    const a = JSON.parse(localStorage.getItem("authUser") || "null");
    return a?.token || a?.accessToken || "";
  } catch {
    return "";
  }
}

/** Build default headers, including Authorization if token exists */
function authHeaders(extra = {}) {
  const t = getToken();
  return {
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
    ...extra,
  };
}

/** Core fetch wrapper with consistent error handling */
async function request(path, { method = "GET", headers = {}, body, raw = false } = {}) {
  const url = path.startsWith("http") ? path : `${BASE}${path}`;

  const res = await fetch(url, {
    method,
    headers,
    body,
    credentials: "include",
  });

  // When caller wants the raw Response (e.g., file download)
  if (raw) return res;

  // Try to parse JSON; fall back to empty object
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = data?.error || data?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

/* ----------------------------- JSON helpers ----------------------------- */

export function get(path, opts = {}) {
  return request(path, {
    method: "GET",
    headers: authHeaders(opts.headers),
  });
}

export function del(path, opts = {}) {
  return request(path, {
    method: "DELETE",
    headers: authHeaders({ "Content-Type": "application/json", ...(opts.headers || {}) }),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

export function post(path, body, opts = {}) {
  return request(path, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json", ...(opts.headers || {}) }),
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

export function put(path, body, opts = {}) {
  return request(path, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json", ...(opts.headers || {}) }),
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

export function patch(path, body, opts = {}) {
  return request(path, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json", ...(opts.headers || {}) }),
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

/* ----------------------------- Upload helper ---------------------------- */
/**
 * Upload FormData (files). Example:
 *   const fd = new FormData();
 *   fd.append("avatar", file);
 *   const r = await upload("/api/users/me/avatar", fd);
 */
export function upload(path, formData, opts = {}) {
  // NOTE: do NOT set Content-Type for FormData; browser will set boundary.
  return request(path, {
    method: opts.method || "POST",
    headers: authHeaders(opts.headers),
    body: formData,
  });
}

/* ------------------------ Convenience grouped API ----------------------- */
// Optional grouped export for convenience
export const api = {
  BASE,
  getToken,
  get,
  post,
  put,
  patch,
  del,
  upload,
};
