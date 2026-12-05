import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Clock3,
  RefreshCw,
  Stethoscope,
  Users,
  CheckCircle2,
  CalendarClock,
  HeartPulse,
} from "lucide-react";
import { api } from "../lib/api";

type MyQueueEntry = {
  _id: string;
  queueNumber: number;
  priority: string;
  status: string;
  checkedInAt: string;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  doctor?: { fullName: string };
  department?: { name: string };
};

const statusStyles: Record<string, string> = {
  WAITING: "bg-amber-50 text-amber-700 ring-amber-200",
  IN_CONSULTATION: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  SERVED: "bg-slate-100 text-slate-600 ring-slate-200",
  SKIPPED: "bg-rose-50 text-rose-700 ring-rose-200",
};

const priorityStyles: Record<string, string> = {
  EMERGENCY: "bg-rose-50 text-rose-700",
  HIGH: "bg-amber-50 text-amber-700",
  NORMAL: "bg-teal-50 text-teal-700",
};

export default function MyQueuePage() {
  const [entries, setEntries] = useState<MyQueueEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      const { data } = await api.get("/queue/mine");
      setEntries(data.entries || []);
      setError("");
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load your queue status."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const activeEntries = entries.filter(
    (entry) => entry.status === "WAITING" || entry.status === "IN_CONSULTATION"
  );

  const waitingEntries = entries.filter((entry) => entry.status === "WAITING");
  const consultationEntries = entries.filter(
    (entry) => entry.status === "IN_CONSULTATION"
  );

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9 md:py-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-teal-300/10 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <Activity size={14} />
              LIVE QUEUE TRACKING
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Your queue, at a glance.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/80 md:text-base">
              Follow your hospital check-in status and estimated waiting time
              without having to ask at the reception desk.
            </p>
          </div>

          <button
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60 md:self-auto"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh status"}
          </button>
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              label: "Active queue entries",
              value: activeEntries.length,
              icon: CalendarClock,
            },
            {
              label: "Currently waiting",
              value: waitingEntries.length,
              icon: Clock3,
            },
            {
              label: "In consultation",
              value: consultationEntries.length,
              icon: Stethoscope,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-teal-50/75">
                    {item.label}
                  </span>
                  <Icon size={17} className="text-teal-100" />
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Your queue entries
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your latest check-ins and consultation progress.
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
          Auto-refreshes every 15 seconds
        </span>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-3xl border border-slate-200 bg-white p-6"
            >
              <div className="h-4 w-32 rounded bg-slate-100" />
              <div className="mt-4 h-9 w-24 rounded bg-slate-100" />
              <div className="mt-6 h-20 rounded-2xl bg-slate-100" />
            </div>
          ))}
        </div>
      ) : entries.length ? (
        <div className="grid gap-5 xl:grid-cols-2">
          {entries.map((entry) => {
            const isWaiting = entry.status === "WAITING";
            const isConsulting = entry.status === "IN_CONSULTATION";

            return (
              <section
                key={entry._id}
                className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5 md:p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      {entry.department?.name || "Hospital department"}
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-sm font-medium text-slate-400">
                        Queue
                      </span>
                      <h3 className="text-4xl font-bold tracking-tight text-slate-900">
                        #{entry.queueNumber}
                      </h3>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
                      statusStyles[entry.status] ||
                      "bg-slate-100 text-slate-600 ring-slate-200"
                    }`}
                  >
                    {entry.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="space-y-5 p-5 md:p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
                        <Stethoscope size={18} />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Assigned doctor</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {entry.doctor?.fullName || "To be confirmed"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                        <Users size={18} />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Queue priority</p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            priorityStyles[entry.priority] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {entry.priority}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isWaiting && (
                    <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50/50 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                          <Clock3 size={17} />
                          Estimated waiting time
                        </div>
                        <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-amber-800">
                          Live estimate
                        </span>
                      </div>
                      <p className="mt-3 text-3xl font-bold tracking-tight text-amber-950">
                        {entry.estimatedWaitMinutes}{" "}
                        <span className="text-base font-semibold">minutes</span>
                      </p>
                      <p className="mt-2 text-sm text-amber-800/80">
                        {entry.patientsAhead} patient(s) ahead of you.
                      </p>
                      <p className="mt-3 border-t border-amber-200/70 pt-3 text-xs leading-5 text-amber-800/70">
                        This estimate uses an average of 15 minutes per patient
                        and may change as the queue progresses.
                      </p>
                    </div>
                  )}

                  {isConsulting && (
                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="rounded-xl bg-white p-2 text-emerald-700">
                        <HeartPulse size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-emerald-900">
                          Your consultation is in progress
                        </p>
                        <p className="mt-1 text-xs leading-5 text-emerald-800/80">
                          Please follow the instructions of the hospital staff.
                        </p>
                      </div>
                    </div>
                  )}

                  {!isWaiting && !isConsulting && (
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <CheckCircle2 size={17} />
                        Queue entry update
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        This queue entry is no longer waiting for consultation.
                      </p>
                    </div>
                  )}

                  <p className="text-xs text-slate-400">
                    Checked in{" "}
                    {new Date(entry.checkedInAt).toLocaleString()}
                  </p>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        !error && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <CalendarClock size={28} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">
              No active queue entry
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              After checking in for an appointment, your queue number and
              waiting information will appear here.
            </p>
          </div>
        )
      )}
    </div>
  );
}