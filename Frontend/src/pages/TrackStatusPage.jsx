import { useEffect, useMemo, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import { api } from "../api/authed";

/* ------------------------ helpers ------------------------ */
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

function bump(iso, mins) {
  if (!iso) return null;
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() + mins);
  return d.toISOString();
}
function toISO(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [h, m] = String(timeStr).split(":").map(Number);
  const d = new Date(dateStr);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.toISOString();
}

/* derive a simple, time-based status for applications */
function deriveAppStatus(app) {
  const submitted = new Date(app.submittedAt || app.createdAt || Date.now());
  const mins = Math.max(0, (Date.now() - submitted.getTime()) / 60000);
  if (mins < 1) return "Submitted";
  if (mins < 5) return "Under Review";
  if (mins < 10) return "Printing";
  return "Ready for Collection";
}

/* build a simple timeline for applications */
function appTimeline(app) {
  const submittedAt = app.submittedAt || app.createdAt;
  const events = [
    { label: "Submitted", at: submittedAt },
    { label: "Under Review", at: bump(submittedAt, 1) },
    { label: "Printing", at: bump(submittedAt, 5) },
    { label: "Ready for Collection", at: bump(submittedAt, 10) },
  ];
  const status = deriveAppStatus(app);
  return { events, status };
}

/* for appointments, keep it simple */
function apptStatus(appt) {
  const dt = new Date(`${appt.date}T${(appt.time || "08:30")}:00`);
  const now = new Date();
  if (now < dt) return "Booked";
  if (now.getTime() - dt.getTime() < 2 * 3600000) return "In Progress";
  return "Completed";
}

function apptTimeline(appt) {
  const created = appt.createdAt;
  const slotISO = toISO(appt.date, appt.time);
  const events = [
    { label: "Booked", at: created },
    { label: "Appointment Time", at: slotISO },
    { label: "Completed", at: bump(slotISO, 2) },
  ];
  const status = apptStatus(appt);
  return { events, status };
}

/* --------------------- normalizers (VERY IMPORTANT) --------------------- */
/** Normalize *any* application shape into {id, submittedAt, createdAt, email, otherNames, surname} */
function normalizeApplication(a) {
  // Try to pick a stable id (server or local fallback)
  const id =
    a.id ||
    a._id ||
    a.ref ||
    a.reference ||
    a.referenceId ||
    (a.paymentIntent && a.paymentIntent.id) ||
    crypto.randomUUID();

  // Names (some flows use fullName, some split)
  const fullName =
    a.fullName ||
    [a.otherNames, a.surname].filter(Boolean).join(" ") ||
    a.applicantName ||
    "";

  // Email (various places)
  const email = a.email || a.applicantEmail || a.contactEmail || a.userEmail || "";

  // Submitted/created times
  const submittedAt = a.submittedAt || a.createdAt || a.created || null;

  // Keep original fields in case the UI needs them later
  return {
    ...a,
    id,
    email,
    submittedAt,
    createdAt: submittedAt,
    // Split full name to match existing UI (“otherNames”, “surname”) without changing layout
    otherNames: a.otherNames || fullName,
    surname: a.surname || "",
  };
}

/** Normalize *any* appointment shape */
function normalizeAppointment(a) {
  const id = a.id || a._id || a.ref || crypto.randomUUID();
  return {
    ...a,
    id,
    createdAt: a.createdAt || a.created || new Date().toISOString(),
    officeName: a.officeName || a.center || a.officeId || "",
    date: a.date || a.appointment?.date || "",
    time: a.time || a.appointment?.time || "",
    fullName:
      a.fullName ||
      a.applicantName ||
      [a.otherNames, a.surname].filter(Boolean).join(" "),
    email: a.email || a.applicantEmail || a.contactEmail || a.userEmail || "",
    mobile: a.mobile || a.phone || a.contactPhone || "",
  };
}

/* read multiple possible local keys to ensure nothing is missed */
function readLocalArrays(keys) {
  const out = [];
  for (const k of keys) {
    try {
      const arr = JSON.parse(localStorage.getItem(k) || "[]");
      if (Array.isArray(arr)) out.push(...arr);
    } catch {
      /* ignore bad storage */
    }
  }
  return out;
}

/* ------------------------ UI atoms ------------------------ */
function StatusBadge({ value }) {
  const map = {
    Submitted: "bg-slate-100 text-slate-700",
    "Under Review": "bg-amber-100 text-amber-800",
    Printing: "bg-indigo-100 text-indigo-800",
    "Ready for Collection": "bg-emerald-100 text-emerald-800",
    Booked: "bg-indigo-100 text-indigo-800",
    "In Progress": "bg-amber-100 text-amber-800",
    Completed: "bg-emerald-100 text-emerald-800",
  };
  const cls = map[value] || "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {value}
    </span>
  );
}

function Timeline({ items, active }) {
  return (
    <ol className="relative ml-3 border-l border-slate-200">
      {items.map((it) => {
        const done =
          items.findIndex((e) => e.label === it.label) <=
          items.findIndex((e) => e.label === active);
        return (
          <li key={it.label} className="mb-4 ml-4">
            <div className={`absolute -left-1.5 h-3 w-3 rounded-full ${done ? "bg-indigo-600" : "bg-slate-300"}`} />
            <div className="text-sm font-medium">{it.label}</div>
            <div className="text-xs text-slate-500">{fmtDate(it.at)}</div>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------ main component ------------------------ */
export default function TrackStatusPage() {
  const [tab, setTab] = useState("applications"); // 'applications' | 'appointments'
  const [query, setQuery] = useState("");
  const [apps, setApps] = useState([]);
  const [appts, setAppts] = useState([]);

  // figure out current user email to filter "mine only"
  const currentEmail = (() => {
    try {
      const auth = JSON.parse(localStorage.getItem("authUser") || "null");
      return auth?.user?.email || auth?.email || null;
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    let ignore = false;

    async function load() {
      /* 1) LOCAL — read all possible keys so “Apply for New Passport” shows up
            (older/newer flows may have different keys) */
      const localAppsRaw = readLocalArrays([
        "applications",          // new flow
        "passportApplications",  // possible legacy
        "apply_submissions",     // possible legacy
      ]);
      const localApptsRaw = readLocalArrays([
        "appointments",          // booking page
        "biometric_appointments" // possible legacy
      ]);

      let mergedApps = localAppsRaw.map(normalizeApplication);
      let mergedAppts = localApptsRaw.map(normalizeAppointment);

      /* 2) SERVER — merge /api results if available */
      try {
        const rA = await api.get("/api/applications?mine=1"); // backend will filter by token
        if (Array.isArray(rA)) mergedApps = [...mergedApps, ...rA.map(normalizeApplication)];
      } catch { /* offline / dev — ignore */ }

      try {
        const rP = await api.get("/api/appointments?mine=1");
        if (Array.isArray(rP)) mergedAppts = [...mergedAppts, ...rP.map(normalizeAppointment)];
      } catch { /* offline — ignore */ }

      /* 3) FILTER to signed-in user only (by email), if we have it */
      if (currentEmail) {
        const emailLc = currentEmail.toLowerCase();
        mergedApps = mergedApps.filter((x) => (x.email || "").toLowerCase() === emailLc);
        mergedAppts = mergedAppts.filter((x) => (x.email || "").toLowerCase() === emailLc);
      }

      // Deduplicate by id
      const uniqBy = (arr) => Object.values(arr.reduce((acc, x) => (acc[x.id] ??= x, acc), {}));
      const finalApps = uniqBy(mergedApps).sort((a, b) =>
        String(b.submittedAt || b.createdAt || "").localeCompare(
          String(a.submittedAt || a.createdAt || "")
        )
      );
      const finalAppts = uniqBy(mergedAppts).sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      );

      if (!ignore) {
        setApps(finalApps);
        setAppts(finalAppts);
      }
    }

    load();
    return () => { ignore = true; };
  }, [currentEmail]);

  // filter box
  const filteredApps = useMemo(() => {
    if (!query.trim()) return apps;
    const q = query.trim().toLowerCase();
    return apps.filter((a) =>
      (a.id || "").toLowerCase().includes(q) ||
      (a.nic || "").toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q)
    );
  }, [apps, query]);

  const filteredAppts = useMemo(() => {
    if (!query.trim()) return appts;
    const q = query.trim().toLowerCase();
    return appts.filter((a) =>
      (a.id || "").toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q) ||
      (a.mobile || "").toLowerCase().includes(q)
    );
  }, [appts, query]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-5xl mx-auto">
        <Card className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Track Status</h1>
              <p className="text-sm text-slate-600">
                Search using your <strong>Reference ID</strong>, <strong>NIC</strong>, or <strong>Email</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                className="w-64 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="e.g. 7b9f… or 2000… or you@email.com"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={() => setQuery("")}
              >
                Clear
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50">
            <button
              className={`px-4 py-2 rounded-lg text-sm ${tab === "applications" ? "bg-white shadow" : "text-slate-600"}`}
              onClick={() => setTab("applications")}
            >
              Applications
            </button>
            <button
              className={`px-4 py-2 rounded-lg text-sm ${tab === "appointments" ? "bg-white shadow" : "text-slate-600"}`}
              onClick={() => setTab("appointments")}
            >
              Appointments
            </button>
          </div>

          {/* Lists */}
          <div className="mt-6 space-y-6">
            {tab === "applications" ? (
              <AppList data={filteredApps} />
            ) : (
              <ApptList data={filteredAppts} />
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

/* --------------------- applications list --------------------- */
function AppList({ data }) {
  if (!data.length) {
    return <EmptyState kind="application" />;
  }

  return (
    <div className="space-y-4">
      {data.map((app) => {
        const { events, status } = appTimeline(app);
        return (
          <Card key={app.id} className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-sm text-slate-600">Reference</div>
                <div className="font-mono text-sm">{app.id}</div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">Submitted</div>
                <div>{fmtDate(app.submittedAt)}</div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">Applicant</div>
                <div className="break-all">
                  {[app.otherNames, app.surname].filter(Boolean).join(" ") || app.email}
                </div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">Status</div>
                <StatusBadge value={status} />
              </div>
            </div>

            <div className="mt-4">
              <Timeline items={events} active={status} />
            </div>

            <div className="mt-4 text-xs text-slate-500">
              <span className="font-medium">Contact:</span> {app.email} • {app.mobile || "—"}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* --------------------- appointments list --------------------- */
function ApptList({ data }) {
  if (!data.length) {
    return <EmptyState kind="appointment" />;
  }

  return (
    <div className="space-y-4">
      {data.map((a) => {
        const { events, status } = apptTimeline(a);
        return (
          <Card key={a.id} className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-sm text-slate-600">Reference</div>
                <div className="font-mono text-sm">{a.id}</div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">Office</div>
                <div>{a.officeName || a.officeId}</div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">When</div>
                <div>{a.date} • {a.time}</div>
              </div>
              <div className="text-sm">
                <div className="text-slate-600">Status</div>
                <StatusBadge value={status} />
              </div>
            </div>

            <div className="mt-4">
              <Timeline items={events} active={status} />
            </div>

            <div className="mt-4 text-xs text-slate-500">
              <span className="font-medium">Contact:</span> {a.fullName || "—"} • {a.email} • {a.mobile}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ------------------------- empty state ------------------------- */
function EmptyState({ kind }) {
  const isApp = kind === "application";
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
      <div className="text-lg font-semibold">No {isApp ? "applications" : "appointments"} found</div>
      <p className="text-sm text-slate-600 mt-1">
        Try a different search (Reference ID, NIC, or Email), or create a new {isApp ? "application" : "appointment"}.
      </p>
    </div>
  );
}
