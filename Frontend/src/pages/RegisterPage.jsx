import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";
import TextInput from "../components/TextInput";

// Use env if available, otherwise default to local dev
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

// Validators
const isEmail = (v) => /^\S+@\S+\.\S+$/.test((v || "").trim());
const isPostal = (v) => /^\d{5}$/.test(String(v || "").trim());
const isNIC = (v) => /^(\d{9}[vVxX]|\d{12})$/.test(String(v || "").trim());
const isPastDate = (v) => {
  const d = new Date(v);
  return !!v && !Number.isNaN(d.getTime()) && d < new Date();
};
// at least 8 chars and at least one special character
const hasSpecial = (v) => /[ !"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(v || "");

export default function RegisterPage() {
  const [form, setForm] = useState({
    surname: "",
    firstName: "",
    middleName: "",
    lastName: "",
    nic: "",
    dob: "",
    address: "",
    city: "",
    postalCode: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.surname.trim()) e.surname = "Required";
    if (!form.firstName.trim()) e.firstName = "Required";
    if (!form.lastName.trim()) e.lastName = "Required";
    if (!isNIC(form.nic)) e.nic = "Invalid NIC (e.g., 200012345678 or 123456789V)";
    if (!isPastDate(form.dob)) e.dob = "Enter a valid past date";
    if (!form.address.trim()) e.address = "Required";
    if (!form.city.trim()) e.city = "Required";
    if (!isPostal(form.postalCode)) e.postalCode = "5-digit postal code";
    if (!isEmail(form.email)) e.email = "Enter a valid email";
    if (!form.password || form.password.length < 8 || !hasSpecial(form.password)) {
      e.password = "Min 8 characters and include a special character";
    }
    if (form.password !== form.confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerErr("");
    if (!validate()) return;

    try {
      setSubmitting(true);

      // Build payload for backend
      const payload = {
        surname: form.surname.trim(),
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim() || undefined,
        lastName: form.lastName.trim(),
        nic: form.nic.trim(),
        dob: form.dob,
        address: form.address.trim(),
        city: form.city.trim(),
        postalCode: String(form.postalCode).trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Common backend message for duplicate email: 409 Conflict
        setServerErr(data?.error || "Registration failed. Please try again.");
        return;
      }

      // Success
      alert("Registration successful! Please sign in to continue.");
      navigate("/signin");
    } catch (err) {
      console.error(err);
      setServerErr("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <Card className="p-6">
          <h1 className="text-2xl font-bold">Create Account</h1>
          <p className="text-sm text-slate-600 mb-6">
            Fill in your details to register. You can sign in after registration.
          </p>

          <form onSubmit={submit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Surname"
                value={form.surname}
                onChange={(v) => set("surname", v)}
                error={errors.surname}
                placeholder=""
              />
              <TextInput
                label="First Name"
                value={form.firstName}
                onChange={(v) => set("firstName", v)}
                error={errors.firstName}
                placeholder=""
              />
              <TextInput
                label="Middle Name"
                value={form.middleName}
                onChange={(v) => set("middleName", v)}
                placeholder="(optional)"
              />
              <TextInput
                label="Last Name"
                value={form.lastName}
                onChange={(v) => set("lastName", v)}
                error={errors.lastName}
                placeholder=""
              />
              <TextInput
                label="NIC Number"
                value={form.nic}
                onChange={(v) => set("nic", v)}
                error={errors.nic}
                placeholder="200012345678 or 123456789V"
              />
              <TextInput
                type="date"
                label="Date of Birth"
                value={form.dob}
                onChange={(v) => set("dob", v)}
                error={errors.dob}
              />
              <TextInput
                className="sm:col-span-2"
                label="Address"
                value={form.address}
                onChange={(v) => set("address", v)}
                error={errors.address}
                placeholder=""
              />
              <TextInput
                label="City"
                value={form.city}
                onChange={(v) => set("city", v)}
                error={errors.city}
                placeholder=""
              />
              <TextInput
                label="Postal Code"
                value={form.postalCode}
                onChange={(v) => set("postalCode", v)}
                error={errors.postalCode}
                placeholder=""
              />
              <TextInput
                className="sm:col-span-2"
                type="email"
                label="Email (Login)"
                value={form.email}
                onChange={(v) => set("email", v)}
                error={errors.email}
                placeholder="you@gmail.com"
              />
              <TextInput
                type="password"
                label="Password"
                value={form.password}
                onChange={(v) => set("password", v)}
                error={errors.password}
                placeholder="At least 8 chars incl. special"
              />
              <TextInput
                type="password"
                label="Confirm Password"
                value={form.confirm}
                onChange={(v) => set("confirm", v)}
                error={errors.confirm}
                placeholder="Repeat password"
              />
            </div>

            {serverErr && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {serverErr}
              </div>
            )}

            <Button
              className="w-full bg-indigo-600 hover:bg-indigo-700"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create Account"}
            </Button>

            <div className="text-sm text-slate-600 text-center">
              Already have an account?{" "}
              <Link to="/signin" className="text-indigo-600 hover:underline">
                Sign in
              </Link>
            </div>
          </form>
        </Card>
      </div>
    </section>
  );
}
