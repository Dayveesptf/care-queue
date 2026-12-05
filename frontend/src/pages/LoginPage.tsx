
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HeartPulse,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  Activity,
  Stethoscope,
  AlertCircle,
  Loader2,
  CalendarDays
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "Unable to sign in. Please check your email and password."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f7f7] lg:grid lg:grid-cols-2">
      {/* Brand panel */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#082f35] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-teal-300/10" />
        <div className="absolute -right-20 -top-20 h-[360px] w-[360px] rounded-full border border-teal-300/10" />
        <div className="absolute -bottom-48 -left-24 h-[550px] w-[550px] rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/carequeue-logo.svg"
            alt="CareQueue"
            className="h-14 w-14 rounded-2xl"
          />
          <div>
            <p className="text-xl font-extrabold tracking-tight">
              CareQueue
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-300">
              Smart hospital management
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl py-16">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-xs font-semibold text-teal-200">
            <Activity size={15} />
            Better care starts with better coordination
          </div>

          <h1 className="text-5xl font-extrabold leading-[1.12] tracking-tight xl:text-6xl">
            A smarter way to manage
            <span className="block text-teal-300">
              patient care.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-slate-300">
            Coordinate appointments, streamline patient queues and bring
            your hospital operations together in one organised workspace.
          </p>

          <div className="mt-12 grid max-w-lg grid-cols-2 gap-3">
            {[
              {
                icon: CalendarDays,
                title: "Appointment management",
                detail: "Organised scheduling"
              },
              {
                icon: Stethoscope,
                title: "Queue coordination",
                detail: "Structured patient flow"
              },
              {
                icon: ShieldCheck,
                title: "Secure access",
                detail: "Role-based workspaces"
              },
              {
                icon: HeartPulse,
                title: "Patient-focused",
                detail: "Designed for better care"
              }
            ].map(item => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm"
              >
                <item.icon size={21} className="text-teal-300" />
                <p className="mt-4 text-xs font-bold text-white">
                  {item.title}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-[11px] text-slate-500">
          <span>CareQueue Hospital Management System</span>
          <span>Built for better coordination</span>
        </div>
      </section>

      {/* Login panel */}
      <section className="flex min-h-screen flex-col justify-between px-5 py-7 sm:px-10 lg:px-12 xl:px-20">
        <div className="flex items-center gap-2 lg:hidden">
          <img
            src="/carequeue-logo.svg"
            alt="CareQueue"
            className="h-11 w-11 rounded-xl"
          />
          <div>
            <p className="font-extrabold text-slate-900">CareQueue</p>
            <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-teal-700">
              Hospital management
            </p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md flex-1 py-12 sm:py-16 lg:flex lg:flex-col lg:justify-center lg:py-0">
          <div className="mb-9">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <HeartPulse size={30} />
            </div>

            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
              Welcome back
            </p>

            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Sign in to CareQueue
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter your account details to access your hospital workspace.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-xs font-bold text-slate-700">
                Email address
              </span>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  className="field h-13 pl-11"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-bold text-slate-700">
                Password
              </span>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  className="field h-13 pl-11 pr-12"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-teal-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-800 to-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-teal-800/15 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing you in...
                </>
              ) : (
                <>
                  Sign in to your account
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Secure access
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <ShieldCheck size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                Protected workspace
              </p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">
                Your account access is controlled by your assigned system role.
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            New patient?{" "}
            <Link
              to="/register"
              className="font-bold text-teal-700 transition hover:text-teal-900"
            >
              Create an account
            </Link>
          </p>
        </div>

        <footer className="pt-6 text-center text-[10px] text-slate-400">
          © {new Date().getFullYear()} CareQueue. All rights reserved.
        </footer>
      </section>
    </main>
  );
}
