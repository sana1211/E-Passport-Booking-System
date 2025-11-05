import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

const API_BASE = "http://localhost:4000";
const isEmail = (v) => /^\S+@\S+\.\S+$/.test((v || "").trim());

export default function SignInPage({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!isEmail(email)) return setErr("Please enter a valid email.");
    if (!password) return setErr("Please enter your password.");

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setErr(data?.error || "Invalid credentials.");

      const auth = { token: data.token, user: data.user || { email, name: email.split("@")[0] } };
      localStorage.setItem("authUser", JSON.stringify(auth));
      onSignedIn?.(auth);
      navigate("/dashboard");
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-md mx-auto">
        <Card className="p-6">
          <h1 className="text-2xl font-bold">Sign In</h1>
          <p className="text-sm text-slate-600 mt-1">Enter your credentials to continue.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-300"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {err && <p className="text-rose-600 text-sm">{err}</p>}

            <Button className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>

            <div className="text-sm text-slate-600 text-center">
              Don’t have an account?{" "}
              <Link to="/register" className="text-indigo-600 hover:underline">Create one</Link>
            </div>
          </form>
        </Card>
      </div>
    </section>
  );
}
