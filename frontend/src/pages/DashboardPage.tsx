
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  ClipboardList,
  Users,
  Stethoscope,
  ArrowUpRight,
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  HeartPulse,
  CalendarCheck,
  TrendingUp
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Appointment } from "../types";

type Summary = {
  totalAppointments: number;
  todayAppointments: number;
  waiting: number;
  inConsultation: number;
  totalPatients: number | null;
  todayServed: number;
};

const emptySummary: Summary = {
  totalAppointments: 0,
  todayAppointments: 0,
  waiting: 0,
  inConsultation: 0,
  totalPatients: null,
  todayServed: 0
};

const statusStyles: Record<string, string> = {
  BOOKED: "bg-blue-50 text-blue-700",
  CHECKED_IN: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-rose-700",
  NO_SHOW: "bg-slate-100 text-slate-600"
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function DashboardPage() {
  const { user } = useAuth();

  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [summaryResponse, appointmentsResponse] = await Promise.all([
          api.get("/dashboard/summary"),
          api.get("/appointments")
        ]);

        if (!active) return;

        setSummary({
          ...emptySummary,
          ...summaryResponse.data.summary
        });

        setAppointments(appointmentsResponse.data.appointments || []);
      } catch {
        if (active) {
          setError("We couldn't load your dashboard. Please refresh and try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.fullName?.split(" ")[0] || "there";

  const stats = [
    {
      label: user?.role === "PATIENT" ? "My appointments" : "Total appointments",
      value: summary.totalAppointments,
      icon: CalendarDays,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-700",
      description: "Appointment records"
    },
    {
      label: "Today's appointments",
      value: summary.todayAppointments,
      icon: Clock3,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-700",
      description: "Scheduled for today"
    },
    {
      label: user?.role === "PATIENT" ? "My waiting entries" : "Waiting in queue",
      value: summary.waiting,
      icon: ClipboardList,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-700",
      description: "Awaiting consultation"
    },
    ...(summary.totalPatients !== null
      ? [{
          label: "Registered patients",
          value: summary.totalPatients,
          icon: Users,
          iconBg: "bg-emerald-50",
          iconColor: "text-emerald-700",
          description: "Patient accounts"
        }]
      : [{
          label: "Currently consulting",
          value: summary.inConsultation,
          icon: Stethoscope,
          iconBg: "bg-teal-50",
          iconColor: "text-teal-700",
          description: "Active consultations"
        }])
  ];

  const appointmentBreakdown = useMemo(() => {
    const counts = {
      BOOKED: 0,
      CHECKED_IN: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      NO_SHOW: 0
    };

    appointments.forEach(appointment => {
      if (appointment.status in counts) {
        counts[appointment.status as keyof typeof counts]++;
      }
    });

    const total = appointments.length || 1;

    return [
      {
        label: "Booked",
        value: counts.BOOKED,
        color: "bg-blue-500",
        percentage: (counts.BOOKED / total) * 100
      },
      {
        label: "Checked in",
        value: counts.CHECKED_IN,
        color: "bg-amber-500",
        percentage: (counts.CHECKED_IN / total) * 100
      },
      {
        label: "Completed",
        value: counts.COMPLETED,
        color: "bg-emerald-500",
        percentage: (counts.COMPLETED / total) * 100
      },
      {
        label: "Cancelled",
        value: counts.CANCELLED,
        color: "bg-rose-400",
        percentage: (counts.CANCELLED / total) * 100
      },
      {
        label: "No show",
        value: counts.NO_SHOW,
        color: "bg-slate-400",
        percentage: (counts.NO_SHOW / total) * 100
      }
    ];
  }, [appointments]);

  const recentAppointments = appointments.slice(0, 8);

  return (
    <div className="space-y-7">
      {/* Welcome panel */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#082f35] via-[#075b5b] to-[#087f78] p-6 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="absolute -bottom-32 right-1/3 h-56 w-56 rounded-full bg-emerald-300/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-100">
              <Activity size={14} />
              Hospital operations
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Good day, {firstName}.
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/75">
              Here's what's happening across your CareQueue workspace.
              Keep appointments organised and patient flow moving.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-teal-100/80">
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck size={14} />
                {new Date().toLocaleDateString("en-NG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                })}
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-teal-200/60 sm:block" />
              <span className="capitalize">
                {user?.role?.toLowerCase()} workspace
              </span>
            </div>
          </div>

          <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-[30px] border border-white/15 bg-white/10 md:flex">
            <HeartPulse size={48} className="text-teal-200" />
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(stat => (
          <div
            key={stat.label}
            className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                  {loading ? "—" : stat.value.toLocaleString()}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {stat.description}
                </p>
              </div>

              <div className={`rounded-2xl p-3 ${stat.iconBg} ${stat.iconColor} transition group-hover:scale-110`}>
                <stat.icon size={21} />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Main dashboard content */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2 className="font-extrabold text-slate-900">
                Recent appointments
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest appointment activity in your workspace.
              </p>
            </div>

            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
              <CalendarDays size={19} />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-14 text-sm text-slate-500">
              <RefreshCw size={18} className="animate-spin text-teal-700" />
              Loading appointments...
            </div>
          ) : recentAppointments.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Appointment</th>
                    <th className="px-5 py-4">Patient</th>
                    <th className="px-5 py-4">Doctor</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {recentAppointments.map(appointment => (
                    <tr
                      key={appointment._id}
                      className="transition hover:bg-teal-50/30"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-800">
                          {formatDate(appointment.scheduledAt)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatTime(appointment.scheduledAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {appointment.patient?.fullName || "You"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {appointment.doctor?.fullName || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            statusStyles[appointment.status] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {appointment.status.replace(/_/g, " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <CalendarDays className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 font-bold text-slate-700">
                No appointments yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Appointment activity will appear here.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-400">
              Showing {recentAppointments.length} of {appointments.length}
            </p>
            <a
              href="/appointments"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 transition hover:text-teal-900"
            >
              View appointments
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        {/* Appointment status breakdown */}
        <div className="rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-slate-900">
                Appointment status
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Breakdown of loaded appointments.
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <TrendingUp size={19} />
            </span>
          </div>

          <div className="mt-7">
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
              {appointmentBreakdown.map(item => (
                <div
                  key={item.label}
                  className={`${item.color} transition-all duration-500`}
                  style={{ width: `${item.percentage}%` }}
                  title={`${item.label}: ${item.value}`}
                />
              ))}
            </div>

            <div className="mt-7 space-y-5">
              {appointmentBreakdown.map(item => (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      <span className="text-xs font-semibold text-slate-600">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-slate-800">
                      {loading ? "—" : item.value}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-[#f1f8f7] p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-white p-2 text-teal-700 shadow-sm">
                <CheckCircle2 size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Queue coordination
                </p>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  Priority is assigned by authorised clinical staff. CareQueue
                  organises the waiting list and does not diagnose or triage
                  patients.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Queue snapshot */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
            <ClipboardList size={23} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Waiting for consultation
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {loading ? "—" : summary.waiting}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="rounded-2xl bg-teal-50 p-3 text-teal-700">
            <Stethoscope size={23} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Currently in consultation
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {loading ? "—" : summary.inConsultation}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
