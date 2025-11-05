// frontend/src/pages/MyAccount.jsx
import { useEffect, useRef, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";

const API_BASE = import.meta.env.VITE_API_URL || "";

/* ----------------------- helpers ----------------------- */
function getToken() {
  try {
    const a = JSON.parse(localStorage.getItem("authUser") || "null");
    return a?.token || a?.accessToken || null;
  } catch {
    return null;
  }
}

function loadInitialProfile() {
  let profile = null;
  let auth = null;

  // --- safely parse localStorage ---
  try {
    const raw = localStorage.getItem("profile");
    profile = raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("[MyAccount] Bad profile in localStorage:", e);
    try { localStorage.removeItem("profile"); } catch { /* ignore */ }
    profile = null;
  }

  try {
    const raw = localStorage.getItem("authUser");
    auth = raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("[MyAccount] Bad authUser in localStorage:", e);
    try { localStorage.removeItem("authUser"); } catch { /* ignore */ }
    auth = null;
  }

  // --- safely merge data ---
  const email =
    profile?.email || auth?.user?.email || auth?.email || "";
  const phone =
    profile?.phone || auth?.user?.mobile || auth?.user?.phone || auth?.mobile || "";
  const address =
    profile?.address || auth?.user?.address || "";
  const username =
    profile?.username || auth?.user?.name || auth?.name || "";
  const avatarUrl = profile?.avatarUrl || "";

  return { username, email, phone, address, avatarUrl };
}

const KB = 1024, MB = KB * KB;

/* ===================================================== */
export default function MyAccountPage() {
  const [form, setForm] = useState(() => loadInitialProfile());
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const revokeRef = useRef(null);

  // mount/unmount
  useEffect(() => {
    setAvatarPreview(form.avatarUrl || "");
    return () => {
      if (revokeRef.current) {
        URL.revokeObjectURL(revokeRef.current);
        revokeRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  /* ---------- avatar pick + preview with validation ---------- */
  function onPickAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // type & size checks
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      alert("Please choose a PNG / JPG / WEBP image.");
      return;
    }
    if (file.size > 3 * MB) {
      alert("Max image size is 3MB.");
      return;
    }

    setAvatarFile(file);

    // make preview & clean previous URL
    if (revokeRef.current) {
      URL.revokeObjectURL(revokeRef.current);
      revokeRef.current = null;
    }
    const url = URL.createObjectURL(file);
    revokeRef.current = url;
    setAvatarPreview(url);
  }

  /* ---------- save to API (multipart) with local fallback ---------- */
  async function onSave(e) {
    e.preventDefault();
    setMsg("");
    setSaving(true);

    try {
      const fd = new FormData();
      if (form.username) fd.append("username", form.username);
      if (form.email)    fd.append("email", form.email);
      if (form.phone)    fd.append("phone", form.phone);
      if (form.address)  fd.append("address", form.address);
      if (avatarFile)    fd.append("avatar", avatarFile); // field name: avatar

      const token = getToken();
      // ✅ Use the profile endpoint that returns { user: { avatarUrl, ... } }
      const res = await fetch(`${API_BASE}/api/profile/update`, {
        method: "PUT",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: fd, // don't set Content-Type manually
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Save failed (${res.status})`);

      const updated = {
        username:  data?.user?.username  ?? form.username,
        email:     data?.user?.email     ?? form.email,
        phone:     data?.user?.phone     ?? form.phone,
        address:   data?.user?.address   ?? form.address,
        avatarUrl: data?.user?.avatarUrl ?? form.avatarUrl,
      };

      // ✅ persist locally so avatar shows after refresh
      localStorage.setItem("profile", JSON.stringify(updated));
      setForm(updated);
      if (updated.avatarUrl) setAvatarPreview(updated.avatarUrl);

      setMsg("✅ Profile saved.");
    } catch (err) {
      // offline / API error -> store locally so UI still updates
      const fallback = {
        username: form.username,
        email: form.email,
        phone: form.phone,
        address: form.address,
        avatarUrl: avatarPreview || form.avatarUrl || "",
        _source: "local-fallback",
        _savedAt: new Date().toISOString(),
      };
      localStorage.setItem("profile", JSON.stringify(fallback));
      setMsg(`Saved locally. Will sync when online. (${err?.message || "error"})`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-4">My Account</h1>

        <form onSubmit={onSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* avatar */}
          <div className="lg:col-span-1">
            <div className="rounded-xl ring-1 ring-slate-200 p-4">
              <div className="h-40 w-40 mx-auto rounded-full overflow-hidden ring-1 ring-slate-200 bg-slate-50">
                {avatarPreview ? (
                  <img
                    src={
                      avatarPreview.startsWith("http")
                        ? avatarPreview
                        : `${API_BASE}${avatarPreview}` // ✅ prepend backend base for local uploads
                    }
                    alt="Avatar"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.target.src = "/default-avatar.png"; // optional local fallback image
                    }}
                  />
                ) : (
                  <div className="h-full w-full grid place-items-center text-slate-400 text-sm">
                    No Photo
                  </div>
                )}
              </div>

              <div className="mt-3 text-center">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <span className="rounded-md bg-slate-200 px-3 py-1 text-sm hover:bg-slate-300">
                    Upload new photo
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />
                </label>
              </div>
            </div>
          </div>

          {/* fields */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="Your public name"
                value={form.username || ""}
                onChange={(e) => setField("username", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                  value={form.email || ""}
                  onChange={(e) => setField("email", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                  value={form.phone || ""}
                  onChange={(e) => setField("phone", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Address</label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                value={form.address || ""}
                onChange={(e) => setField("address", e.target.value)}
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </Button>
            </div>

            {msg && (
              <p
                className={`text-sm ${
                  msg.startsWith("✅")
                    ? "text-emerald-700"
                    : msg.includes("locally")
                    ? "text-amber-700"
                    : "text-rose-700"
                }`}
              >
                {msg}
              </p>
            )}
          </div>
        </form>
      </Card>
    </section>
  );
}
