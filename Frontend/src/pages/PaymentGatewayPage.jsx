import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

/* ---------------- utils ---------------- */
const loadIntents = () => JSON.parse(localStorage.getItem("paymentIntents") || "{}");
const saveIntents = (obj) => localStorage.setItem("paymentIntents", JSON.stringify(obj));
const getIntent = (id) => loadIntents()[id] || null;
const upsertIntent = (intent) => {
  const map = loadIntents();
  map[intent.id] = intent;
  saveIntents(map);
};

const luhn = (num) => {
  const s = String(num).replace(/\s+/g, "");
  if (!/^\d{12,19}$/.test(s)) return false;
  let sum = 0, dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = +s[i];
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return sum % 10 === 0;
};
const isFutureExpiry = (mmYY) => {
  const m = /^\s*(\d{2})\s*\/\s*(\d{2})\s*$/.exec(mmYY);
  if (!m) return false;
  const [_, mm, yy] = m;
  const month = +mm, year = 2000 + +yy;
  if (month < 1 || month > 12) return false;
  const end = new Date(year, month, 0, 23, 59, 59);
  return end >= new Date();
};

/* --------------- page --------------- */
export default function PaymentGatewayPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const intentId = params.get("intent");
  const returnTo = params.get("return") || "/apply";
  const [intent, setIntent] = useState(null);
  const [method, setMethod] = useState("visa"); // visa | mastercard | lankapay
  const [form, setForm] = useState({ name: "", number: "", expiry: "", cvc: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!intentId) return;
    let i = getIntent(intentId);
    if (!i) {
      // fallback — create a default intent so page is usable directly
      i = { id: intentId, amount: 20000, currency: "LKR", status: "requires_payment_method", meta: { from: "apply" } };
      upsertIntent(i);
    }
    setIntent(i);
  }, [intentId]);

  const networkLabel = useMemo(() => ({
    visa: "Visa",
    mastercard: "Mastercard",
    lankapay: "LankaPay (Any Sri Lankan bank card)",
  }[method]), [method]);

  if (!intent) return null;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Cardholder name required";
    if (!luhn(form.number)) e.number = "Enter a valid card number";
    if (!isFutureExpiry(form.expiry)) e.expiry = "Invalid expiry (MM/YY)";
    if (!/^\d{3,4}$/.test(form.cvc)) e.cvc = "3–4 digit CVC";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = () => {
    if (!validate()) return;
    const paid = {
      ...intent,
      status: "succeeded",
      paidAt: new Date().toISOString(),
      txnId: "txn_" + Math.random().toString(36).slice(2, 10),
      method,
      last4: form.number.replace(/\s+/g, "").slice(-4),
    };
    upsertIntent(paid);
    alert(`Payment successful (LKR ${intent.amount.toLocaleString()}).`);
    navigate(returnTo + `?intent=${encodeURIComponent(intent.id)}#payment`);
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <Card className="p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          {/* Summary */}
          <div className="md:w-1/2">
            <h1 className="text-2xl font-bold">Pay Application Fee</h1>
            <p className="text-sm text-slate-600 mt-1">Reference intent: <span className="font-mono">{intent.id}</span></p>

            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <div className="text-sm font-medium mb-2">Order Summary</div>
              <div className="text-3xl font-semibold">LKR {intent.amount.toLocaleString()}</div>
              <div className="text-sm text-slate-600 mt-1">e-Passport Application Fee</div>
            </div>

            <div className="mt-4 text-xs text-slate-500">
              Secured via demo gateway. Use any Luhn-valid test number (e.g. 4242 4242 4242 4242).
            </div>
          </div>

          {/* Form */}
          <div className="md:w-1/2">
            <div className="flex gap-2 mb-4">
              <button
                className={`px-3 py-2 rounded-lg ring-1 ${method==="visa"?"bg-white ring-indigo-600":"bg-slate-50 ring-slate-200"}`}
                onClick={()=>setMethod("visa")}
                title="Visa"
              >💳 Visa</button>
              <button
                className={`px-3 py-2 rounded-lg ring-1 ${method==="mastercard"?"bg-white ring-indigo-600":"bg-slate-50 ring-slate-200"}`}
                onClick={()=>setMethod("mastercard")}
                title="Mastercard"
              >💳 Mastercard</button>
              <button
                className={`px-3 py-2 rounded-lg ring-1 ${method==="lankapay"?"bg-white ring-indigo-600":"bg-slate-50 ring-slate-200"}`}
                onClick={()=>setMethod("lankapay")}
                title="LankaPay"
              >🇱🇰 LankaPay</button>
            </div>

            <div className="text-sm font-medium mb-2">{networkLabel}</div>

            <div className="space-y-3">
              <Field error={errors.name}>
                <input className={input()} placeholder="Cardholder Name" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/>
              </Field>
              <Field error={errors.number}>
                <input className={input()} placeholder="Card Number" inputMode="numeric"
                  value={form.number} onChange={(e)=>setForm({...form,number:e.target.value})}/>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field error={errors.expiry}>
                  <input className={input()} placeholder="MM/YY" value={form.expiry} onChange={(e)=>setForm({...form,expiry:e.target.value})}/>
                </Field>
                <Field error={errors.cvc}>
                  <input className={input()} placeholder="CVC" inputMode="numeric" value={form.cvc} onChange={(e)=>setForm({...form,cvc:e.target.value})}/>
                </Field>
              </div>
            </div>

            <Button className="mt-5 w-full bg-amber-500 hover:bg-amber-600" onClick={pay}>
              Pay LKR {intent.amount.toLocaleString()}
            </Button>

            <Button
              className="mt-2 w-full bg-slate-200 text-slate-900 hover:bg-slate-300"
              onClick={() => navigate(returnTo)}
            >
              Cancel & Return
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}

/* tiny UI pieces */
function Field({ children, error }) {
  return (
    <div>
      {children}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
const input = () =>
  "w-full rounded-md border px-3 py-2 outline-none border-slate-300 focus:ring-2 focus:ring-indigo-300 bg-white";
