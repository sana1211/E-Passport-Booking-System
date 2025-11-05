// src/components/ForgotPasswordDialog.jsx
import { useEffect, useRef, useState } from "react";
import Button from "./Button";
import Card from "./Card";

export default function ForgotPasswordDialog({ open, onClose }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setEmail("");
      setSent(false);
      setError("");
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email");
      return;
    }
    // TODO: replace with real API call
    setSent(true);
    setError("");
  };

  return (
    <div aria-modal="true" role="dialog" className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-0 grid place-items-center px-4">
        <Card className="w-full max-w-md p-6 relative">
          <button
            onClick={onClose}
            className="absolute right-3 top-3 rounded-md p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
            type="button"
          >
            ✕
          </button>

          <div className="mb-5">
            <h2 className="text-2xl font-bold">Reset your password</h2>
            <p className="text-sm text-slate-600">
              Enter the email linked to your account. We’ll send you a password reset link.
            </p>
          </div>

          {sent ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-green-50 text-green-800 text-sm p-3 ring-1 ring-green-100">
                If an account exists for <strong>{email}</strong>, a reset link has been sent.
                Please check your inbox (and spam).
              </div>
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700" onClick={onClose}>
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={
                    "w-full rounded-xl border px-3 py-2 outline-none " +
                    (error
                      ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
                      : "border-slate-300 focus:ring-2 focus:ring-indigo-300")
                  }
                  placeholder="you@example.com"
                />
                {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
              </div>

              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">Send reset link</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
