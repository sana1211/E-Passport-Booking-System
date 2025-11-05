import { useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import { submitRenewal } from "../flows/passportFlows"; // NEW: backend call

/* ---------------------------- helpers ---------------------------- */
const isNIC = (v) => /^(\d{9}[vVxX]|\d{12})$/.test(String(v || "").trim());
const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v || "").trim());
const isPassport = (v) => /^[A-Z]\d{7,8}$/i.test(String(v || "").trim());

/* --------------------------- component --------------------------- */
export default function RenewPassportPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    surname: "",
    givenNames: "",
    nic: "",
    oldPassportNo: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    reason: "",
    uploads: {},

    // For confirmation display
    id: "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false); // NEW: submitting state
  const [msg, setMsg] = useState("");          // NEW: status text

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validateStep = () => {
    const e = {};
    if (step === 1) {
      if (!form.surname.trim()) e.surname = "Required";
      if (!form.givenNames.trim()) e.givenNames = "Required";
      if (!isNIC(form.nic)) e.nic = "Invalid NIC";
    }
    if (step === 2) {
      if (!isPassport(form.oldPassportNo)) e.oldPassportNo = "Invalid Passport No";
      if (!isEmail(form.email)) e.email = "Invalid Email";
      if (!form.phone.trim()) e.phone = "Required";
    }
    if (step === 3) {
      if (!form.reason.trim()) e.reason = "Please specify reason for renewal";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep()) setStep((s) => s + 1);
  };
  const back = () => setStep((s) => s - 1);

  // UPDATED: Final submit -> POST /api/renewals
  const submit = async () => {
    setMsg("");
    // Optional: ensure prior steps are valid before posting
    const prevStep = step;
    for (let s = 1; s <= 3; s++) {
      if (step !== s) setStep(s);
      if (!validateStep()) {
        // bounce the user to the first invalid step
        if (prevStep !== s) setStep(s);
        return;
      }
    }

    // Build payload for backend from current form
    const payload = {
      email: form.email,
      fullName: `${form.givenNames} ${form.surname}`.trim(),
      mobile: form.phone,

      oldPassportNo: form.oldPassportNo,
      expiryDate: "", // not collected in your UI; leave blank or add a field later
      reason: form.reason,

      // delivery/pickup are not present in this screen — keep empty to avoid UI changes
      deliveryMode: "",
      pickupCenter: "",

      // appointment is not selected here; you can book it on the Appointments page
      appointment: { center: "", date: "", time: "" },

      // Convert uploads object -> docs array (use file names if you don't upload files yet)
      docs: [
        form.uploads.passport && { kind: "oldPassport", name: form.uploads.passport.name },
        form.uploads.nic && { kind: "nic", name: form.uploads.nic.name },
        form.uploads.bc && { kind: "birthCert", name: form.uploads.bc.name },
        form.uploads.photo && { kind: "photo", name: form.uploads.photo.name },
      ].filter(Boolean),
    };

    try {
      setSaving(true);
      const r = await submitRenewal(payload); // { ok:true, id, ref }
      setMsg(`Renewal submitted ✓ Ref: ${r.ref}`);
      // Keep your existing confirmation UI: it shows form.id
      setForm((f) => ({ ...f, id: r.ref || r.id || "" }));
      setStep(6);
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <Card className="p-6">
          <ProgressBar step={step} />
          {step === 1 && <Step1 form={form} set={set} errors={errors} />}
          {step === 2 && <Step2 form={form} set={set} errors={errors} />}
          {step === 3 && <Step3 form={form} set={set} errors={errors} />}
          {step === 4 && <Step4 form={form} />}
          {step === 5 && (
            <Step5
              form={form}
              submit={submit}     // use the async submit above
              saving={saving}     // NEW
              msg={msg}           // NEW
            />
          )}
          {step === 6 && <Confirmation form={form} />}

          <div className="mt-8 flex items-center justify-between">
            {step > 1 && step < 6 ? (
              <Button
                type="button"
                className="bg-slate-200 text-slate-900 hover:bg-slate-300"
                onClick={back}
              >
                Back
              </Button>
            ) : (
              <div />
            )}
            {step < 5 && (
              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={next}
              >
                {step === 4 ? "Review" : "Next"}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

/* --------------------------- step views --------------------------- */
function Step1({ form, set, errors }) {
  return (
    <>
      <h2 className="text-xl font-bold mb-4">1. Personal Information</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextInput label="Surname" value={form.surname} onChange={(v)=>set("surname",v)} error={errors.surname}/>
        <TextInput label="Given Names" value={form.givenNames} onChange={(v)=>set("givenNames",v)} error={errors.givenNames}/>
        <TextInput label="NIC Number" value={form.nic} onChange={(v)=>set("nic",v)} error={errors.nic}/>
        <TextArea label="Address" value={form.address} onChange={(v)=>set("address",v)}/>
      </div>
    </>
  );
}

function Step2({ form, set, errors }) {
  return (
    <>
      <h2 className="text-xl font-bold mb-4">2. Contact & Old Passport</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextInput label="Old Passport No" value={form.oldPassportNo} onChange={(v)=>set("oldPassportNo",v)} error={errors.oldPassportNo}/>
        <TextInput type="email" label="Email" value={form.email} onChange={(v)=>set("email",v)} error={errors.email}/>
        <TextInput label="Phone Number" value={form.phone} onChange={(v)=>set("phone",v)} error={errors.phone}/>
        <TextInput label="City" value={form.city} onChange={(v)=>set("city",v)}/>
        <TextInput label="Postal Code" value={form.postalCode} onChange={(v)=>set("postalCode",v)}/>
      </div>
    </>
  );
}

function Step3({ form, set, errors }) {
  return (
    <>
      <h2 className="text-xl font-bold mb-4">3. Reason & Uploads</h2>
      <TextArea label="Reason for Renewal" value={form.reason} onChange={(v)=>set("reason",v)} error={errors.reason}/>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FileInput label="Upload Old Passport Scan" onFile={(f)=>set("uploads",{...form.uploads,passport:f})}/>
        <FileInput label="Upload NIC Scan" onFile={(f)=>set("uploads",{...form.uploads,nic:f})}/>
        <FileInput label="Upload Birth Certificate (optional)" onFile={(f)=>set("uploads",{...form.uploads,bc:f})}/>
        <FileInput label="Upload Recent Photograph" onFile={(f)=>set("uploads",{...form.uploads,photo:f})}/>
      </div>
    </>
  );
}

function Step4({ form }) {
  return (
    <>
      <h2 className="text-xl font-bold mb-4">4. Review Information</h2>
      <table className="w-full text-sm border border-slate-200 rounded-xl overflow-hidden">
        <tbody>
          {Object.entries(form).map(([k, v]) =>
            typeof v === "object" ? null : (
              <tr key={k} className="even:bg-slate-50">
                <td className="p-2 font-medium text-slate-700 capitalize">{k}</td>
                <td className="p-2 text-slate-800">{v || "—"}</td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </>
  );
}

/* UPDATED: use async submit + show status */
function Step5({ submit, saving, msg }) {
  return (
    <>
      <h2 className="text-xl font-bold mb-4">5. Declaration & Submit</h2>
      <p className="text-sm text-slate-700 mb-4">
        I declare that the information provided above is true and correct. I understand that submitting false information may lead to rejection or legal action.
      </p>

      {!!msg && (
        <p className={`mb-3 text-sm ${msg.startsWith("❌") ? "text-rose-700" : "text-emerald-700"}`}>
          {msg}
        </p>
      )}

      <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={submit} disabled={saving}>
        {saving ? "Submitting…" : "Submit Renewal"}
      </Button>
    </>
  );
}

function Confirmation({ form }) {
  return (
    <div className="text-center py-10">
      <h2 className="text-2xl font-bold mb-4 text-emerald-700">✅ Renewal Submitted</h2>
      <p className="text-slate-700 mb-3">
        Your renewal request has been submitted successfully.
      </p>
      <p className="text-slate-600 text-sm">
        Reference ID: <strong>{form.id}</strong>
      </p>
      <p className="mt-2 text-sm">A confirmation email will be sent to {form.email}.</p>
    </div>
  );
}

/* --------------------------- small UI parts --------------------------- */
function ProgressBar({ step }) {
  const steps = ["Personal", "Contact", "Uploads", "Review", "Declaration", "Done"];
  return (
    <div className="flex justify-between items-center mb-8">
      {steps.map((s, i) => (
        <div key={s} className="flex-1 flex items-center">
          <div
            className={`flex items-center justify-center h-8 w-8 rounded-full text-xs font-bold ${
              i + 1 <= step ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            {i + 1}
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 ${i + 1 < step ? "bg-indigo-600" : "bg-slate-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function TextInput({ label, type="text", value, onChange, error }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e)=>onChange(e.target.value)}
        className={`w-full rounded-xl border px-3 py-2 outline-none ${
          error
            ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
            : "border-slate-300 focus:ring-2 focus:ring-indigo-300"
        }`}
      />
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

function TextArea({ label, value, onChange, error }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <textarea
        rows={3}
        value={value}
        onChange={(e)=>onChange(e.target.value)}
        className={`w-full rounded-xl border px-3 py-2 outline-none ${
          error
            ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
            : "border-slate-300 focus:ring-2 focus:ring-indigo-300"
        }`}
      />
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

function FileInput({ label, onFile }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        type="file"
        onChange={(e)=>onFile(e.target.files?.[0])}
        className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
      />
    </div>
  );
}
