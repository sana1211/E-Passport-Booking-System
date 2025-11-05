import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

/* NEW: backend flow helper */
import { bookAppointment } from "../flows/passportFlows";

/* ------------------------- mock data ------------------------- */
const offices = [
  { id: "battaramulla", name: "Head Office — Battaramulla" },
  { id: "kandy", name: "Regional Office — Kandy" },
  { id: "matara", name: "Regional Office — Matara" },
  { id: "kurunegala", name: "Regional Office — Kurunegala" },
];

const services = ["Normal Service", "One-Day Service"];

/* Generate simple half-hour time slots between 08:30–15:30 */
function makeSlots() {
  const slots = [];
  for (let h = 8; h <= 15; h++) {
    for (let m of [0, 30]) {
      const label = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      if (h === 8 && m < 30) continue; // start at 08:30
      if (h === 15 && m > 30) continue; // end at 15:30
      slots.push(label);
    }
  }
  return slots;
}
const ALL_SLOTS = makeSlots();

/* ------------------------- helpers ------------------------- */
const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v).trim());
const isSLMobile = (v) => /^(?:0\d{9}|\+94\d{9})$/.test(String(v).trim());
const isFutureDate = (v) => {
  if (!v) return false;
  const d = new Date(v);
  const today = new Date();
  d.setHours(0,0,0,0);
  today.setHours(0,0,0,0);
  return d >= today;
};
const isWeekend = (v) => {
  const d = new Date(v);
  const day = d.getDay(); // 0 Sun, 6 Sat
  return day === 0 || day === 6;
};

/* -------------- simulate per-office unavailable times -------------- */
function getUnavailableSlots(dateStr, officeId) {
  // Simple mock: block a few slots based on office+date hash
  if (!dateStr || !officeId) return new Set();
  const hash = [...(dateStr + officeId)].reduce((a, c) => a + c.charCodeAt(0), 0);
  const blocked = new Set();
  for (let i = 0; i < 5; i++) {
    const idx = (hash + i * 7) % ALL_SLOTS.length;
    blocked.add(ALL_SLOTS[idx]);
  }
  return blocked;
}

/* --------------------------- component --------------------------- */
export default function BookAppointmentPage() {
  const navigate = useNavigate();

  // Pre-fill contact from saved profile if available
  const initialContact = (() => {
    try {
      const p = JSON.parse(localStorage.getItem("profile") || "null");
      return {
        fullName:
          [p?.firstName, p?.middleName, p?.lastName || p?.surname].filter(Boolean).join(" ") ||
          "",
        email: p?.email || "",
        mobile: "",
      };
    } catch {
      return { fullName: "", email: "", mobile: "" };
    }
  })();

  const [step, setStep] = useState(1);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    officeId: "",
    service: "",
    date: "",
    time: "",
    ...initialContact,
    notes: "",
  });

  // NEW: save state for backend call + message
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const blockedSlots = useMemo(
    () => getUnavailableSlots(form.date, form.officeId),
    [form.date, form.officeId]
  );

  const availableSlots = useMemo(
    () => ALL_SLOTS.filter((t) => !blockedSlots.has(t)),
    [blockedSlots]
  );

  useEffect(() => {
    // reset time if it becomes unavailable or date/office changes
    if (form.time && blockedSlots.has(form.time)) set("time", "");
  }, [blockedSlots]); // eslint-disable-line

  const validateStep1 = () => {
    const e = {};
    if (!offices.some((o) => o.id === form.officeId)) e.officeId = "Select an office";
    if (!services.includes(form.service)) e.service = "Select a service";
    if (!isFutureDate(form.date)) e.date = "Choose today or a future weekday";
    if (isWeekend(form.date)) e.date = "Appointments are only on weekdays";
    if (!form.time) e.time = "Select a time";
    if (!form.fullName.trim()) e.fullName = "Enter your full name";
    if (!isEmail(form.email)) e.email = "Enter a valid email";
    if (!isSLMobile(form.mobile)) e.mobile = "Enter SL mobile (0XXXXXXXXX or +94XXXXXXXXX)";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // UPDATED: confirm booking -> call backend
  const submit = async () => {
    if (!agree) {
      alert("Please confirm the appointment declaration.");
      return;
    }
    setMsg("");
    try {
      setSaving(true);

      const officeName = offices.find((o) => o.id === form.officeId)?.name || form.officeId;

      // Call backend (auth header automatically added by flow helper)
      // You can pass linkedApplicationId if you’re booking for a specific application.
      await bookAppointment({
        purpose: "biometric",
        center: officeName,
        date: form.date,
        time: form.time,
        // linkedApplicationId: undefined,
      });

      setMsg("✅ Appointment booked.");
      alert("Appointment booked ✓");
      navigate("/");
    } catch (e) {
      setMsg(`❌ ${e.message}`);
      alert(`❌ ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (key) =>
    "w-full rounded-xl border px-3 py-2 outline-none " +
    (errors[key]
      ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
      : "border-slate-300 focus:ring-2 focus:ring-indigo-300");

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <Card className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">Book Appointment</h1>
            <p className="text-sm text-slate-600">
              Choose your office, date and time, then review your booking.
            </p>
          </div>

          {/* Progress */}
          <div className="mb-6 grid grid-cols-2 gap-2 text-sm">
            <div className={"rounded-xl px-3 py-2 text-center " + (step === 1 ? "bg-indigo-600 text-white" : "bg-slate-100")}>
              1 - Select & Details
            </div>
            <div className={"rounded-xl px-3 py-2 text-center " + (step === 2 ? "bg-indigo-600 text-white" : "bg-slate-100")}>
              2 - Review & Confirm
            </div>
          </div>

          {step === 1 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (validateStep1()) setStep(2);
              }}
              className="space-y-8"
            >
              {/* Selection */}
              <fieldset className="space-y-4">
                <legend className="font-semibold">Appointment Selection</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Office</label>
                    <select
                      value={form.officeId}
                      onChange={(e) => set("officeId", e.target.value)}
                      className={inputClass("officeId")}
                    >
                      <option value="">Select office</option>
                      {offices.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                    {errors.officeId && <p className="mt-1 text-xs text-rose-600">{errors.officeId}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Service</label>
                    <select
                      value={form.service}
                      onChange={(e) => set("service", e.target.value)}
                      className={inputClass("service")}
                    >
                      <option value="">Select service</option>
                      {services.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {errors.service && <p className="mt-1 text-xs text-rose-600">{errors.service}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Date</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => set("date", e.target.value)}
                      className={inputClass("date")}
                    />
                    {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
                    {form.date && isWeekend(form.date) && (
                      <p className="mt-1 text-xs text-amber-700">Selected date is a weekend; please pick a weekday.</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Time</label>
                    <select
                      value={form.time}
                      onChange={(e) => set("time", e.target.value)}
                      className={inputClass("time")}
                      disabled={!form.date || !form.officeId}
                    >
                      <option value="">{!form.date || !form.officeId ? "Select office & date first" : "Select time"}</option>
                      {availableSlots.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {errors.time && <p className="mt-1 text-xs text-rose-600">{errors.time}</p>}
                    {!!form.date && !!form.officeId && blockedSlots.size > 0 && (
                      <p className="mt-1 text-xs text-slate-500">Some times are unavailable for the selected date & office.</p>
                    )}
                  </div>
                </div>
              </fieldset>

              {/* Contact */}
              <fieldset className="space-y-4">
                <legend className="font-semibold">Applicant Contact</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1">Full Name</label>
                    <input
                      value={form.fullName}
                      onChange={(e) => set("fullName", e.target.value)}
                      className={inputClass("fullName")}
                      placeholder="As per NIC/passport"
                    />
                    {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                      className={inputClass("email")}
                      placeholder="you@example.com"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Mobile (SMS reminder)</label>
                    <input
                      value={form.mobile}
                      onChange={(e) => set("mobile", e.target.value)}
                      className={inputClass("mobile")}
                      placeholder="0XXXXXXXXX or +94XXXXXXXXX"
                    />
                    {errors.mobile && <p className="mt-1 text-xs text-rose-600">{errors.mobile}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1">Notes (optional)</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) => set("notes", e.target.value)}
                      className={inputClass("notes")}
                      rows={3}
                      placeholder="Any additional information"
                    />
                  </div>
                </div>
              </fieldset>

              <div className="flex items-center justify-end gap-3">
                <Button
                  type="button"
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={() => navigate(-1)}
                >
                  Cancel
                </Button>
                <Button className="bg-indigo-600 hover:bg-indigo-700">Continue to Review</Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">Review your appointment</h2>

              <SummaryCard form={form} />

              <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-100 text-sm">
                <strong>Declaration:</strong> I will bring original identification documents for verification,
                and I understand that missing documents or late arrival may require rebooking.
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="size-4"
                />
                I confirm the above declaration.
              </label>

              {!!msg && (
                <div className={`text-sm ${msg.startsWith("✅") ? "text-emerald-700" : "text-rose-700"}`}>
                  {msg}
                </div>
              )}

              <div className="flex items-center justify-between">
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={() => setStep(1)}
                >
                  Back to Edit
                </Button>
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={submit}
                  disabled={saving}
                >
                  {saving ? "Booking…" : "Confirm Booking"}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}

/* --------------------------- summary card --------------------------- */
function SummaryCard({ form }) {
  const officeName =
    offices.find((o) => o.id === form.officeId)?.name || form.officeId || "—";

  const rows = [
    ["Office", officeName],
    ["Service", form.service || "—"],
    ["Date", form.date || "—"],
    ["Time", form.time || "—"],
    ["Full Name", form.fullName || "—"],
    ["Email", form.email || "—"],
    ["Mobile", form.mobile || "—"],
    ["Notes", form.notes || "—"],
  ];

  return (
    <div className="rounded-2xl ring-1 ring-slate-200 overflow-hidden">
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="even:bg-slate-50">
              <td className="w-56 p-3 font-medium text-slate-700">{k}</td>
              <td className="p-3 text-slate-800 break-words">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
