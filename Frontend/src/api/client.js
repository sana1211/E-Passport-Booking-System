// Centralized API client for your frontend.
// - Reads base URL from VITE_API_URL (e.g., http://localhost:4000)
// - Automatically sends JSON, credentials, and Authorization (if token exists)
// - Exposes helpers: api, get, post, put, patch, del

const DEFAULT_TIMEOUT_MS = 20000; // 20s

function withTimeout(promise, ms = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return {
    exec: (async () => {
      try {
        const res = await promise(controller.signal);
        clearTimeout(id);
        return res;
      } catch (e) {
        clearTimeout(id);
        throw e.name === "AbortError" ? new Error("Network timeout") : e;
      }
    })(),
    signal: controller.signal
  };
}

export async function api(
  path,
  {
    method = "GET",
    body,
    headers = {},
    auth = true,            // include Authorization: Bearer <token> if present
    raw = false,            // if true, return Response (not parsed)
    timeout = DEFAULT_TIMEOUT_MS,
    // if you call with a full URL, leave base empty; otherwise prefix /api/...
    baseOverride = null
  } = {}
) {
  // If path already starts with http, don't prefix base
  const baseFromEnv = import.meta.env.VITE_API_URL || "";
  const base = baseOverride ?? (path.startsWith("http") ? "" : baseFromEnv);
  const url = `${base}${path}`;

  const token = auth ? localStorage.getItem("token") : null;

  // Decide how to send the body
  let finalBody = undefined;
  let finalHeaders = { ...headers };

  const isFormData = body instanceof FormData;
  if (body !== undefined) {
    if (isFormData) {
      finalBody = body; // browser sets correct boundaries
    } else {
      finalHeaders["Content-Type"] = finalHeaders["Content-Type"] || "application/json";
      finalBody = JSON.stringify(body);
    }
  }

  if (token) finalHeaders["Authorization"] = `Bearer ${token}`;

  const run = async (signal) => {
    const res = await fetch(url, {
      method,
      headers: finalHeaders,
      body: finalBody,
      credentials: "include",
      signal
    });

    if (raw) return res;

    // Try to parse JSON, but don't crash if empty
    const text = await res.text();
    const data = text ? (() => { try { return JSON.parse(text); } catch { return { message: text }; } })() : {};

    if (!res.ok) {
      const msg = data?.error || data?.message || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  };

  return (await withTimeout(run, timeout)).exec;
}

// Convenience helpers
export const get   = (p, opts) => api(p, { ...opts, method: "GET" });
export const post  = (p, body, opts) => api(p, { ...opts, method: "POST", body });
export const put   = (p, body, opts) => api(p, { ...opts, method: "PUT", body });
export const patch = (p, body, opts) => api(p, { ...opts, method: "PATCH", body });
export const del   = (p, opts) => api(p, { ...opts, method: "DELETE" });
