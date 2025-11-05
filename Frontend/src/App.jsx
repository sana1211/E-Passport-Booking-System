import { useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate, Navigate } from "react-router-dom";
import "./App.css";

import Button from "./components/Button";
import ServicesSection from "./components/ServicesSection";
import HelpSection from "./components/HelpSection";
import ContactSection from "./components/ContactSection";

import ApplyPage from "./pages/ApplyPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import TrackStatusPage from "./pages/TrackStatusPage";
import RenewPassportPage from "./pages/RenewPassportPage";
import PaymentGatewayPage from "./pages/PaymentGatewayPage";

import DashboardPage from "./pages/DashboardPage";
import SignInPage from "./pages/SignInPage";
import RegisterPage from "./pages/RegisterPage";
import MyAccountPage from "./pages/MyAccount";

// NEW pages
import BiometricPage from "./pages/BiometricPage";

/* --------------------- Auth Route --------------------- */
function AuthRoute({ children }) {
  const auth = (() => {
    try {
      return JSON.parse(localStorage.getItem("authUser") || "null");
    } catch {
      return null;
    }
  })();

  const token = auth?.token || auth?.accessToken || null;
  if (!token) return <Navigate to="/signin" replace />;
  return children;
}

/* ------------------------------- Header ------------------------------- */
function Header({ user, onSignOut }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // Prefer username saved by MyAccount; fallback to auth info
  const displayName = (() => {
    try {
      const p = JSON.parse(localStorage.getItem("profile") || "null");
      if (p?.username) return p.username;
    } catch {
      /* ignore parse errors */
    }
    return user?.user?.fullName || user?.user?.name || user?.name || "User";
  })();

  const SignedOutLinks = () => (
    <>
      <Link className="hover:text-indigo-600" to="/">Home</Link>
      <Link className="hover:text-indigo-600" to="/services">Services</Link>
      <Link className="hover:text-indigo-600" to="/help">Help</Link>
      <Link className="hover:text-indigo-600" to="/contact">Contact</Link>
    </>
  );

  const SignedInLinks = () => (
    <>
      <Link className="hover:text-indigo-600" to="/dashboard">Dashboard</Link>
      <Link className="hover:text-indigo-600" to="/services">Services</Link>
      <Link className="hover:text-indigo-600" to="/help">Help</Link>
      <Link className="hover:text-indigo-600" to="/contact">Contact</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-wide">
          E-Passport Sri Lanka
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {user ? <SignedInLinks /> : <SignedOutLinks />}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-slate-700">Hi, {displayName}</span>
              <Button onClick={() => navigate("/account")}>My Account</Button>
              <Button className="bg-indigo-500 hover:bg-indigo-600" onClick={onSignOut}>
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => navigate("/signin")}>Sign In</Button>
              <Button onClick={() => navigate("/register")}>Register</Button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100"
          aria-label="Open menu"
          onClick={() => setOpen((v) => !v)}
        >
          ☰
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white">
          <div className="px-4 py-3 flex flex-col gap-2 text-sm">
            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
                <Link to="/services" onClick={() => setOpen(false)}>Services</Link>
                <Link to="/help" onClick={() => setOpen(false)}>Help</Link>
                <Link to="/contact" onClick={() => setOpen(false)}>Contact</Link>

                <Link to="/account" onClick={() => setOpen(false)}>My Account</Link>
                <Button
                  onClick={() => {
                    setOpen(false);
                    onSignOut();
                  }}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to="/" onClick={() => setOpen(false)}>Home</Link>
                <Link to="/services" onClick={() => setOpen(false)}>Services</Link>
                <Link to="/help" onClick={() => setOpen(false)}>Help</Link>
                <Link to="/contact" onClick={() => setOpen(false)}>Contact</Link>

                <Button onClick={() => { setOpen(false); navigate("/signin"); }}>
                  Sign In
                </Button>
                <Button onClick={() => { setOpen(false); navigate("/register"); }}>
                  Register
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/* ------------------------------- Hero ------------------------------- */
function Hero() {
  const navigate = useNavigate();
  return (
    <section className="relative">
      <div
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://www.travelvoice.lk/wp-content/uploads/2025/02/TV-web-25-feb-27.png')",
        }}
      />
      <div className="absolute inset-0 -z-10 bg-black/40" />
      <div className="mx-auto max-w-6xl px-4 py-20 text-white">
        <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
          Fast, safe and easy without traffic jams
        </h1>
        <p className="mt-3 max-w-2xl text-white/90">
          Apply for your Sri Lankan passport, book appointments, track status, and renew — all in one place.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button className="bg-indigo-500 hover:bg-indigo-600" onClick={() => navigate("/apply")}>
            Apply
          </Button>
          <Button className="bg-indigo-500 hover:bg-indigo-600" onClick={() => navigate("/renew")}>
            Re-New Passport
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Home ------------------------------ */
function HomePage() {
  return (
    <>
      <Hero />
      <ServicesSection />
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-2xl font-bold mb-6">Contact Us</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left */}
          <div className="space-y-4">
            <p className="text-slate-700">
              For inquiries about passport applications, renewals, or appointment scheduling,
              please contact the <strong>Department of Immigration &amp; Emigration – Sri Lanka</strong>.
            </p>

            <ul className="space-y-2 text-slate-700 text-sm">
              <li>
                <span className="font-semibold">🏢 Address:</span> “Suhurupaya”, Sri Subhuthipura
                Road, Battaramulla 10120, Sri Lanka
              </li>
              <li>
                <span className="font-semibold">☎ Phone:</span> +94 11 532 9000 / 532 9200
              </li>
              <li>
                <span className="font-semibold">📧 Email:</span> info@immigration.gov.lk
              </li>
              <li>
                <span className="font-semibold">🕒 Office Hours:</span> Mon–Fri 8:30 AM – 4:15 PM
              </li>
            </ul>

            <div className="mt-6">
              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={() => window.open("https://www.immigration.gov.lk/", "_blank")}
              >
                Visit Official Website
              </Button>
            </div>
          </div>

          {/* Right: map */}
          <div className="rounded-2xl overflow-hidden shadow-lg ring-1 ring-black/10">
            <iframe
              title="Department of Immigration & Emigration Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d63399.57517937923!2d79.8688317!3d6.8994308!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ae25bcf1ee99a1b%3A0x68721a3d5d67d8b5!2sDepartment%20of%20Immigration%20and%20Emigration!5e0!3m2!1sen!2slk!4v1709372823456!5m2!1sen!2slk"
            width="100%"
            height="420"
            style={{ border: 0 }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </>
  );
}

/* ------------------------------- App ------------------------------- */
export default function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem("authUser");
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        /* ignore bad storage */
      }
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("authUser");
    localStorage.removeItem("profile"); // clear cached username/avatar
    setUser(null);
    navigate("/signin");
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <Header user={user} onSignOut={handleSignOut} />

      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesSection />} />
          <Route path="/help" element={<HelpSection />} />
          <Route path="/contact" element={<ContactSection />} />
          <Route path="/apply" element={<ApplyPage />} />
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/track" element={<TrackStatusPage />} />
          <Route path="/renew" element={<RenewPassportPage />} />
          <Route path="/pay" element={<PaymentGatewayPage />} />

          {/* Auth Routes */}
          <Route path="/signin" element={<SignInPage onSignedIn={(auth) => setUser(auth)} />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <AuthRoute>
                <DashboardPage />
              </AuthRoute>
            }
          />
          <Route
            path="/account"
            element={
              <AuthRoute>
                <MyAccountPage />
              </AuthRoute>
            }
          />
          {/* alias */}
          <Route
            path="/my-account"
            element={
              <AuthRoute>
                <MyAccountPage />
              </AuthRoute>
            }
          />

          {/* NEW: Biometric (protected) */}
          <Route
            path="/biometric"
            element={
              <AuthRoute>
                <BiometricPage />
              </AuthRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
