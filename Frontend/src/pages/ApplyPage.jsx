// frontend/src/pages/ApplyPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

/* existing helpers */
import { submitNewApplication, bookAppointment } from "../flows/passportFlows";

/* NEW: OTP api helpers */
import { requestOtp, verifyOtp } from "../api/otp";

/* ----------------------- helper utils ----------------------- */
const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v || "").trim());
const isNIC = (v) => /^(\d{9}[vVxX]|\d{12})$/.test(String(v || "").trim());
const isPastDate = (v) => {
  const d = new Date(v);
  return !!v && !Number.isNaN(d.getTime()) && d < new Date();
};
const KB = 1024, MB = KB * KB;

const readFileAsDataURL = (file) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });

function makeSlots() {
  const slots = [];
  for (let h = 9; h <= 15; h++)
    for (let m of [0, 30]) slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`);
  return slots;
}
const ALL_SLOTS = makeSlots();
function getUnavailableSlots(dateStr) {
  if (!dateStr) return new Set();
  const hash = [...dateStr].reduce((a, c) => a + c.charCodeAt(0), 0);
  const s = new Set();
  for (let i = 0; i < 5; i++) s.add(ALL_SLOTS[(hash + i * 11) % ALL_SLOTS.length]);
  return s;
}

/* ---------------- payment intent store ---------------- */
const loadIntents = () => JSON.parse(localStorage.getItem("paymentIntents") || "{}");
const saveIntents = (obj) => localStorage.setItem("paymentIntents", JSON.stringify(obj));
const getIntent = (id) => loadIntents()[id] || null;
const upsertIntent = (intent) => {
  const map = loadIntents();
  map[intent.id] = intent;
  saveIntents(map);
};

/* ================================================================
   MAIN PAGE
================================================================ */
export default function ApplyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState(() => Number(localStorage.getItem("applyStep") || 1));
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(() => {
    const saved = localStorage.getItem("applyForm");
    return saved
      ? JSON.parse(saved)
      : {
          // 1
          email: "",
          mobile: "",
          otp: "",
          emailVerified: false,
          mobileVerified: false,
          // 2
          fullName: "",
          nic: "",
          dob: "",
          address1: "",
          address2: "",
          district: "",
          postal: "",
          // 3
          nicFront: null,
          nicBack: null,
          bc: null,
          photo: null,
          k35a: null,
          // 4
          passportType: "",
          urgency: "",
          deliveryMode: "",
          pickupCenter: "",
          notes: "",
          // 5
          paymentIntent: null,
          // 6
          apptDate: "",
          apptTime: "",
          // 7
          applicationRef: "",
        };
  });

  // persist
  useEffect(() => {
    localStorage.setItem("applyForm", JSON.stringify(form));
  }, [form]);
  useEffect(() => {
    localStorage.setItem("applyStep", String(step));
  }, [step]);

  // handle return from payment page
  useEffect(() => {
    const fromGateway = new URLSearchParams(location.search).get("intent");
    if (fromGateway) {
      const i = getIntent(fromGateway);
      if (i?.status === "succeeded") setForm((f) => ({ ...f, paymentIntent: i }));
    }
  }, [location.search]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  /* ---------------------- validation per step ---------------------- */
  const validate = () => {
    const e = {};
    if (step === 1) {
      if (!isEmail(form.email)) e.email = "Enter a valid email";
      if (!form.mobile.trim()) e.mobile = "Required";
      if (!form.otp.trim()) e.otp = "Enter the OTP";
      if (!form.emailVerified || !form.mobileVerified) e.verify = "Verify both email & mobile";
    }
    if (step === 2) {
      if (!form.fullName.trim()) e.fullName = "Required";
      if (!isNIC(form.nic)) e.nic = "Invalid NIC";
      if (!isPastDate(form.dob)) e.dob = "Enter valid DOB";
      if (!form.address1.trim()) e.address1 = "Required";
      if (!form.district.trim()) e.district = "Required";
      if (!form.postal.trim()) e.postal = "Required";
    }
    if (step === 3) {
      if (!form.nicFront) e.nicFront = "Required";
      if (!form.nicBack) e.nicBack = "Required";
      if (!form.photo) e.photo = "Required";
      if (!form.bc) e.bc = "Required";
      if (!form.k35a) e.k35a = "Required";
    }
    if (step === 4) {
      if (!form.passportType) e.passportType = "Required";
      if (!form.urgency) e.urgency = "Required";
      if (!form.deliveryMode) e.deliveryMode = "Required";
      if (form.deliveryMode === "Pickup" && !form.pickupCenter) e.pickupCenter = "Pickup center required";
    }
    if (step === 6) {
      if (!form.apptDate) e.apptDate = "Select a date";
      if (!form.apptTime) e.apptTime = "Select a time";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validate()) setStep((s) => Math.min(s + 1, 7));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  /* ---------------------- FINAL SUBMIT (Step 7) ---------------------- */
  const submit = async () => {
    const collected = {
      email: form.email,
      mobile: form.mobile,
      fullName: form.fullName,
      nic: form.nic,
      dob: form.dob,
      address: [form.address1, form.address2].filter(Boolean).join(", "),
      city: form.district,
      postalCode: form.postal,
      passportType: form.passportType,
      urgency: form.urgency,
      deliveryMode: form.deliveryMode,
      pickupCenter: form.pickupCenter,
      notes: form.notes,
      appointment: {
        center: form.pickupCenter || "Immigration Office",
        date: form.apptDate,
        time: form.apptTime,
      },
      docs: [
        form.nicFront ? { kind: "nicFront", name: form.nicFront.name } : null,
        form.nicBack ? { kind: "nicBack", name: form.nicBack.name } : null,
        form.bc ? { kind: "birthCert", name: form.bc.name } : null,
        form.photo ? { kind: "photo", name: form.photo.name } : null,
        form.k35a ? { kind: "k35a", name: form.k35a.name } : null,
      ].filter(Boolean),
    };

    try {
      const r = await submitNewApplication(collected);
      localStorage.removeItem("applyForm");
      localStorage.removeItem("applyStep");
      setForm((f) => ({ ...f, applicationRef: r.ref }));
      alert(`Application submitted! Ref: ${r.ref}`);
      navigate("/track");
    } catch (e) {
      alert(`❌ ${e.message}`);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <Card className="p-6">
        <WizardHeader current={step} />

        <div className="mt-6">
          {step === 1 && <Step1_Verification form={form} set={set} errors={errors} />}
          {step === 2 && <Step2_Profile form={form} set={set} errors={errors} />}
          {step === 3 && <Step3_Documents form={form} set={set} errors={errors} />}
          {step === 4 && <Step4_Details form={form} set={set} errors={errors} />}
          {step === 5 && <Step5_Payment form={form} set={set} />}
          {step === 6 && <Step6_Appointment form={form} set={set} errors={errors} />}
          {step === 7 && <Step7_Review form={form} onSubmit={submit} onEdit={(t)=>setStep(t)} />}
        </div>

        <div className="mt-8 flex items-center justify-between">
          {step > 1 && step < 7 ? (
            <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={back}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 7 && (
            <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={next}>
              {step === 6 ? "Review" : "Next"}
            </Button>
          )}
        </div>
      </Card>
    </section>
  );
}

/* ================================================================
   COMPONENTS
================================================================ */

function WizardHeader({ current }) {
  const steps = ["Account", "Profile", "Documents", "Details", "Payment", "Appointment", "Review"];
  return (
    <div className="flex items-center gap-3 overflow-x-auto">
      {steps.map((label, i) => {
        const n = i + 1, active = n === current, done = n < current;
        return (
          <div key={label} className="flex items-center gap-3">
            <div
              className={`h-8 w-8 rounded-full grid place-items-center text-xs font-bold ${
                active ? "bg-amber-400 text-white" : done ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
              }`}
            >
              {n}
            </div>
            <div className="text-sm whitespace-nowrap">{label}</div>
            {n < steps.length && <div className={`h-0.5 w-14 ${done ? "bg-emerald-600" : "bg-slate-200"}`} />}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Step 1 — Verification ---------------- */
function Step1_Verification({ form, set, errors }) {
  const [sendingTarget, setSendingTarget] = useState(null); // 'email' | 'mobile' | null
  const [verifying, setVerifying] = useState(false);

  async function sendOTP(target) {
    try {
      if (target === "email") {
        if (!isEmail(form.email)) return alert("Enter valid email");
        setSendingTarget("email");
        await requestOtp({ email: form.email });
        alert("OTP sent to email.");
      } else {
        if (!form.mobile.trim()) return alert("Enter valid mobile");
        setSendingTarget("mobile");
        await requestOtp({ phone: form.mobile });
        alert("OTP sent to mobile.");
      }
    } catch (e) {
      alert(`❌ ${e.message}`);
    } finally {
      setSendingTarget(null);
    }
  }

  /**
   * Verify & Continue:
   * - If email not verified, verifies email with the entered code.
   * - Else if mobile not verified, verifies mobile with the entered code.
   * - You can press twice: first for email, then for SMS.
   */
  async function doVerify() {
    const code = String(form.otp || "").trim();
    if (!code) return alert("Enter the OTP");

    try {
      setVerifying(true);

      if (!form.emailVerified) {
        await verifyOtp({ email: form.email, code });
        set("emailVerified", true);
        set("otp", "");
        alert("Email verified.");
        return;
      }

      if (!form.mobileVerified) {
        await verifyOtp({ phone: form.mobile, code });
        set("mobileVerified", true);
        set("otp", "");
        alert("Mobile verified.");
        return;
      }

      alert("Already verified.");
    } catch (e) {
      alert(`❌ ${e.message}`);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 1 — Account & Contact Verification</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Labeled label="Email">
            <input
              className={input(errors.email)}
              placeholder="Email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Labeled>
          <Labeled label="Mobile">
            <input
              className={input(errors.mobile)}
              placeholder="Mobile"
              value={form.mobile}
              onChange={(e) => set("mobile", e.target.value)}
            />
          </Labeled>
          <Labeled label="Enter OTP">
            <input
              className={input(errors.otp || errors.verify)}
              placeholder="6-digit code"
              value={form.otp}
              onChange={(e) => set("otp", e.target.value)}
            />
          </Labeled>

          <div className="flex gap-3">
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => sendOTP("email")}
              disabled={sendingTarget !== null}
            >
              {sendingTarget === "email" ? "Sending…" : "Send OTP (Email)"}
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => sendOTP("mobile")}
              disabled={sendingTarget !== null}
            >
              {sendingTarget === "mobile" ? "Sending…" : "Send OTP (Mobile)"}
            </Button>
          </div>

          <Button
            className="bg-indigo-600 hover:bg-indigo-700"
            onClick={doVerify}
            disabled={verifying}
          >
            {verifying ? "Verifying…" : "Verify & Continue"}
          </Button>

          {(form.emailVerified || form.mobileVerified) && (
            <p className="text-xs text-slate-600">
              {form.emailVerified ? "✅ Email verified" : "❌ Email not verified"} •{" "}
              {form.mobileVerified ? "✅ Mobile verified" : "❌ Mobile not verified"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Step 2 — Profile ---------------- */
function Step2_Profile({ form, set, errors }) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 2 — Applicant Profile</h2>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Personal</legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Labeled label="Full Name">
            <input
              className={input(errors.fullName)}
              placeholder="Full Name"
              value={form.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
          </Labeled>
          <Labeled label="NIC Number">
            <input
              className={input(errors.nic)}
              placeholder="NIC Number"
              value={form.nic}
              onChange={(e) => set("nic", e.target.value)}
            />
          </Labeled>
          <Labeled label="DOB">
            <input
              type="date"
              className={input(errors.dob)}
              value={form.dob}
              onChange={(e) => set("dob", e.target.value)}
            />
          </Labeled>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Address</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Labeled label="Address Line 1" className="sm:col-span-2">
            <input
              className={input(errors.address1)}
              placeholder="Address Line 1"
              value={form.address1}
              onChange={(e) => set("address1", e.target.value)}
            />
          </Labeled>
          <Labeled label="Address Line 2" className="sm:col-span-2">
            <input
              className={input()}
              placeholder="Address Line 2 (optional)"
              value={form.address2}
              onChange={(e) => set("address2", e.target.value)}
            />
          </Labeled>
          <Labeled label="District">
            <input
              className={input(errors.district)}
              placeholder="District"
              value={form.district}
              onChange={(e) => set("district", e.target.value)}
            />
          </Labeled>
          <Labeled label="Postal Code">
            <input
              className={input(errors.postal)}
              placeholder="Postal Code"
              value={form.postal}
              onChange={(e) => set("postal", e.target.value)}
            />
          </Labeled>
        </div>
      </fieldset>
    </div>
  );
}

/* ---------------- Step 3 — Documents ---------------- */
function Step3_Documents({ form, set, errors }) {
  const onPick = (key, accept, maxMB = 10) => async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!accept.test(f.type)) return alert("Invalid file type");
    if (f.size > maxMB * MB) return alert(`Max ${maxMB}MB`);
    const dataUrl = await readFileAsDataURL(f);
    set(key, { name: f.name, type: f.type, size: f.size, dataUrl });
  };

  const Doc = ({ title, keyName }) => {
    const f = form[keyName];
    return (
      <div className="rounded-xl border border-slate-200 p-4 relative">
        <div className="absolute right-3 top-3 text-xs rounded-md px-2 py-0.5 ring-1 ring-slate-200 bg-slate-50 text-slate-600">
          {f ? "Uploaded" : "Pending"}
        </div>
        <div className="text-sm font-medium mb-2">{title}</div>
        <div className="h-32 border-2 border-dashed border-slate-200 rounded-lg grid place-items-center text-slate-400 text-xs">
          {f ? f.name : "No file selected"}
        </div>
        <div className="mt-3">
          <label className="inline-block">
            <span className="cursor-pointer rounded-md bg-indigo-900/90 text-white px-3 py-1 text-sm">
              Browse
            </span>
            <input
              type="file"
              className="hidden"
              onChange={onPick(keyName, /application\/pdf|image\/(jpeg|png)/)}
            />
          </label>
          {errors[keyName] && <p className="text-xs text-rose-600 mt-2">{errors[keyName]}</p>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 3 — Document Uploads</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Doc title="NIC Front" keyName="nicFront" />
        <Doc title="NIC Back" keyName="nicBack" />
        <Doc title="K-35A Form" keyName="k35a" />
        <Doc title="Birth Certificate" keyName="bc" />
        <Doc title="Photo" keyName="photo" />
      </div>
    </div>
  );
}

/* ---------------- Step 4 — Details ---------------- */
function Step4_Details({ form, set, errors }) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 4 — Application Details</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Labeled label="Passport Type">
          <input
            className={input(errors.passportType)}
            placeholder="Passport Type"
            value={form.passportType}
            onChange={(e) => set("passportType", e.target.value)}
          />
        </Labeled>
        <Labeled label="Urgency">
          <input
            className={input(errors.urgency)}
            placeholder="Urgency"
            value={form.urgency}
            onChange={(e) => set("urgency", e.target.value)}
          />
        </Labeled>
        <Labeled label="Delivery Mode">
          <input
            className={input(errors.deliveryMode)}
            placeholder="Delivery Mode (Pickup / Post)"
            value={form.deliveryMode}
            onChange={(e) => set("deliveryMode", e.target.value)}
          />
        </Labeled>
      </div>

      <Labeled label="Pickup Center (if pickup)">
        <input
          className={input(errors.pickupCenter)}
          placeholder="Pickup Center"
          value={form.pickupCenter}
          onChange={(e) => set("pickupCenter", e.target.value)}
        />
      </Labeled>

      <Labeled label="Notes / Info">
        <textarea
          rows={6}
          className={input()}
          placeholder="Any additional information"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
        />
      </Labeled>

      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
        Show fees and policies here
      </div>
    </div>
  );
}

/* ---------------- Step 5 — Payment ---------------- */
function Step5_Payment({ form, set }) {
  const navigate = useNavigate();

  const ensureIntent = () => {
    if (form.paymentIntent?.status === "succeeded") return form.paymentIntent;
    let intent = form.paymentIntent;
    if (!intent?.id) {
      intent = {
        id: "pi_" + Math.random().toString(36).slice(2, 10),
        amount: 20000,
        currency: "LKR",
        status: "requires_payment_method",
        createdAt: new Date().toISOString(),
        meta: { from: "apply" },
      };
      set("paymentIntent", intent);
    }
    upsertIntent(intent);
    return intent;
  };

  const goToGateway = () => {
    const i = ensureIntent();
    const url = `/pay?intent=${encodeURIComponent(i.id)}&return=${encodeURIComponent("/apply")}`;
    navigate(url);
  };

  const paid = form.paymentIntent?.status === "succeeded";

  return (
    <div className="space-y-6" id="payment">
      <h2 className="text-lg font-semibold">Step 5 — Fee Payment</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="text-sm font-medium mb-2">Order Summary</div>
          <div className="h-64 rounded-lg bg-white ring-1 ring-slate-200 grid place-items-center text-slate-500 text-sm">
            LKR 20,000 — Passport Application
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <div className="text-sm font-medium mb-2">Payment</div>

          {!paid ? (
            <>
              <div className="rounded-lg bg-slate-50 p-4 text-sm">
                Pay securely with <strong>Visa</strong>, <strong>Mastercard</strong>, or{" "}
                <strong>LankaPay (any Sri Lankan bank card)</strong> on the next page.
              </div>
              <div className="mt-4 flex justify-end">
                <Button className="bg-amber-500 hover:bg-amber-600" onClick={goToGateway}>
                  Go to Payment Page
                </Button>
              </div>
            </>
          ) : (
            <div className="rounded-lg bg-emerald-50 p-4 text-emerald-800 text-sm">
              ✅ Payment received • {form.paymentIntent.txnId} •{" "}
              {new Date(form.paymentIntent.paidAt).toLocaleString()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Step 6 — Appointment ---------------- */
function Step6_Appointment({ form, set, errors }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + monthOffset + 1, 0);

  const days = useMemo(() => {
    const arr = [];
    for (let d = 1; d <= lastDay.getDate(); d++) {
      arr.push(new Date(firstDay.getFullYear(), firstDay.getMonth(), d));
    }
    return arr;
  }, [monthOffset]); // eslint-disable-line

  const dateStr = (d) => d.toISOString().slice(0, 10);
  const blocked = useMemo(() => getUnavailableSlots(form.apptDate), [form.apptDate]);
  const availableSlots = ALL_SLOTS.filter((t) => !blocked.has(t));

  async function handleConfirmSlot() {
    setMsg("");
    if (!form.apptDate || !form.apptTime) {
      setMsg("Select a date and a time first.");
      return;
    }
    try {
      setSaving(true);
      await bookAppointment({
        purpose: "biometric",
        center: form.pickupCenter || "Immigration Office",
        date: form.apptDate,
        time: form.apptTime,
      });
      setMsg("✅ Appointment reserved.");
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 6 — Appointment Booking</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calendar */}
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-medium">Calendar</div>
            <div className="flex gap-2">
              <Button className="bg-slate-200 text-slate-900 hover:bg-slate-300" onClick={()=>setMonthOffset((x)=>x-1)}>Prev</Button>
              <Button className="bg-slate-200 text-slate-900 hover:bg-slate-300" onClick={()=>setMonthOffset((x)=>x+1)}>Next</Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3">
            {days.map((d) => {
              const ds = dateStr(d);
              const isPast = d < new Date(new Date().toDateString());
              const selected = form.apptDate === ds;
              return (
                <button
                  key={ds}
                  disabled={isPast}
                  onClick={() => { set("apptDate", ds); set("apptTime", ""); }}
                  className={`h-16 rounded-lg ring-1 ring-slate-200 text-sm
                    ${isPast ? "bg-slate-100 text-slate-400" : "bg-white hover:bg-slate-50"}
                    ${selected ? "outline outline-2 outline-indigo-600" : ""}`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
          {errors.apptDate && <p className="text-xs text-rose-600 mt-2">{errors.apptDate}</p>}
        </div>

        {/* Time slots */}
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="text-sm font-medium mb-3">Time Slots</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {availableSlots.map((t) => {
              const selected = form.apptTime === t;
              return (
                <button
                  key={t}
                  disabled={!form.apptDate}
                  onClick={() => set("apptTime", t)}
                  className={`h-12 rounded-md border-2 px-4 text-sm font-medium
                    ${selected ? "border-indigo-700 text-indigo-700"
                      : "border-slate-300 hover:border-indigo-700"}`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          {errors.apptTime && <p className="text-xs text-rose-600 mt-2">{errors.apptTime}</p>}

          <div className="mt-6 flex justify-end">
            <Button className="bg-indigo-900/90 hover:bg-indigo-900/80" onClick={handleConfirmSlot} disabled={saving}>
              {saving ? "Saving…" : "Confirm Slot"}
            </Button>
          </div>
          {msg && <p className="mt-2 text-sm">{msg}</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Step 7 — Review ---------------- */
function Step7_Review({ form, onEdit, onSubmit }) {
  const Section = ({ title, children }) => (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="text-sm font-medium mb-2">{title}</div>
      <div className="min-h-28">{children}</div>
    </div>
  );

  const Row = ({ k, v }) => (
    <div className="flex items-start justify-between py-1 text-sm">
      <div className="text-slate-600">{k}</div>
      <div className="font-medium text-slate-800 max-w-[60%] text-right">{v || "—"}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Step 7 — Review & Confirmation</h2>

      <Section title="Summary Section 1 — Account & Profile">
        <Row k="Email" v={form.email} />
        <Row k="Mobile" v={form.mobile} />
        <Row k="Full Name" v={form.fullName} />
        <Row k="NIC" v={form.nic} />
        <Row k="DOB" v={form.dob} />
        <Row k="Address" v={[form.address1, form.address2].filter(Boolean).join(", ")} />
        <Row k="District" v={form.district} />
        <Row k="Postal" v={form.postal} />
      </Section>

      <Section title="Summary Section 2 — Details & Appointment">
        <Row k="Passport Type" v={form.passportType} />
        <Row k="Urgency" v={form.urgency} />
        <Row k="Delivery Mode" v={form.deliveryMode} />
        <Row k="Pickup Center" v={form.pickupCenter} />
        <Row k="Notes" v={form.notes} />
        <Row k="Appointment Date" v={form.apptDate} />
        <Row k="Appointment Time" v={form.apptTime} />
      </Section>

      <Section title="Summary Section 3 — Documents">
        <Row k="NIC Front" v={form.nicFront?.name} />
        <Row k="NIC Back" v={form.nicBack?.name} />
        <Row k="Birth Certificate" v={form.bc?.name} />
        <Row k="Photo" v={form.photo?.name} />
        <Row k="K-35A" v={form.k35a?.name} />
      </Section>

      <div className="flex items-center justify-end gap-3">
        <Button className="bg-amber-500 hover:bg-amber-600" onClick={() => onEdit(2)}>
          Edit Sections
        </Button>
        <Button className="bg-amber-500 hover:bg-amber-600" onClick={onSubmit}>
          Submit
        </Button>
      </div>
    </div>
  );
}

/* ---------------- tiny UI helpers ---------------- */
function Labeled({ label, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      {label && <div className="text-xs font-semibold mb-1">{label}</div>}
      {children}
    </label>
  );
}
const input = (hasError) =>
  `w-full rounded-md border px-3 py-2 outline-none ${
    hasError
      ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
      : "border-slate-300 focus:ring-2 focus:ring-indigo-300"
  } bg-white`;
