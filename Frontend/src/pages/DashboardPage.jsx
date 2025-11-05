import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

const API_BASE = "http://localhost:4000";

/** Get token + display name from localStorage in a resilient way */
function useAuthInfo() {
  const [auth, setAuth] = useState(() => {
    try {
      const raw = localStorage.getItem("authUser");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const token = auth?.token || auth?.accessToken || null;
  const name =
    auth?.user?.name ||
    auth?.name ||
    auth?.user?.email?.split("@")[0] ||
    auth?.email?.split?.("@")[0] ||
    "User";

  return { token, name, refresh: () => setAuth(JSON.parse(localStorage.getItem("authUser") || "null")) };
}

async function fetchWithAuth(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const msg = data?.error || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return res.json();
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { token, name } = useAuthInfo();

  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [renews, setRenews] = useState([]);
  const [error, setError] = useState("");

  // Guard: must be signed in
  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return;
    let ignore = false;

    async function load() {
      try {
        setLoading(true);
        setError("");
        const [a, r] = await Promise.all([
          fetchWithAuth(`${API_BASE}/api/applications`, token),
          fetchWithAuth(`${API_BASE}/api/renewals`, token),
        ]);
        if (!ignore) {
          setApps(a || []);
          setRenews(r || []);
        }
      } catch (e) {
        if (!ignore) setError(e.message || "Failed to load data");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [token]);

  const recentApps = useMemo(() => (apps || []).slice(0, 5), [apps]);
  const recentRenews = useMemo(() => (renews || []).slice(0, 5), [renews]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Welcome, {name}</h1>
        <p className="text-slate-600 mt-1">
          Manage your passport services, appointments, and payments here.
        </p>
      </div>

      {/* ---------------- Quick Actions ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-5 flex flex-col gap-3">
          <div className="font-semibold">Apply for New Passport</div>
          <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => navigate("/apply")}>
            Start Application
          </Button>
        </Card>

        <Card className="p-5 flex flex-col gap-3">
          <div className="font-semibold">Renew Passport</div>
          <Button onClick={() => navigate("/renew")}>Open Renewals</Button>
        </Card>

        <Card className="p-5 flex flex-col gap-3">
          <div className="font-semibold">Book Appointment</div>
          <Button onClick={() => navigate("/book")}>Find Slots</Button>
        </Card>

        <Card className="p-5 flex flex-col gap-3">
          <div className="font-semibold">Track Status</div>
          <Button onClick={() => navigate("/track")}>Track</Button>
        </Card>

        {/* ✅ NEW CARD: Verify Biometric Capture */}
        <Card className="p-5 flex flex-col gap-3">
          <div className="font-semibold">Verify Biometric Capture</div>
          <p className="text-sm text-slate-600">
            Verify your face and fingerprints before your appointment.
          </p>
          <Button onClick={() => navigate("/biometric")}>Open Biometric</Button>
        </Card>

        {/* ✅ NEW CARD: Visit Office Appointment */}
        
      </div>

      {/* ---------------- Error Message ---------------- */}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* ---------------- Data Grids ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Applications</h2>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => navigate("/apply")}
            >
              New
            </Button>
          </div>

          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading applications…</p>
            ) : recentApps.length === 0 ? (
              <p className="text-sm text-slate-500">No applications yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {recentApps.map((a) => (
                  <li key={a._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {a.ref || "(no ref)"} — {a.passportType || a.passport_type || "N/A"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {new Date(a.createdAt).toLocaleString()} • {a.status}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {a.status !== "submitted" && (
                        <Button
                          className="bg-indigo-600 hover:bg-indigo-700"
                          onClick={() =>
                            navigate("/apply", { state: { applicationId: a._id } })
                          }
                        >
                          Continue
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        {/* Recent Renewals */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Renewals</h2>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => navigate("/renew")}
            >
              New
            </Button>
          </div>

          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading renewals…</p>
            ) : recentRenews.length === 0 ? (
              <p className="text-sm text-slate-500">No renewals yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {recentRenews.map((r) => (
                  <li key={r._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {r.ref || "(no ref)"} — {r.oldPassportNo || r.old_passport_no}
                      </div>
                      <div className="text-xs text-slate-500">
                        {new Date(r.createdAt).toLocaleString()} • {r.status}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.status !== "submitted" && (
                        <Button
                          onClick={() =>
                            navigate("/renew", { state: { renewalId: r._id } })
                          }
                        >
                          Continue
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        {/* Appointment & Payment place-holders (optional) */}
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold">Next Steps</h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="font-medium mb-1">Upcoming Appointment</div>
              <p className="text-sm text-slate-600">
                Book or review your biometrics appointment for submitted applications.
              </p>
              <Button className="mt-3" onClick={() => navigate("/book")}>
                Manage Appointments
              </Button>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="font-medium mb-1">Payments</div>
              <p className="text-sm text-slate-600">
                Complete pending payments or view receipts for completed orders.
              </p>
              <Button className="mt-3" onClick={() => navigate("/pay")}>
                Open Payments
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
