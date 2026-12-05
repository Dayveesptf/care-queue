import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Activity,
  Clock3,
  Stethoscope,
  CheckCircle2,
  Users,
  AlertTriangle,
  Play,
  Check,
  ClipboardList,
} from "lucide-react";
import { api } from "../lib/api";
import type { QueueEntry } from "../types";

const priorityStyle: Record<string, string> = {
  EMERGENCY: "bg-rose-50 text-rose-700 ring-rose-200",
  HIGH: "bg-amber-50 text-amber-700 ring-amber-200",
  NORMAL: "bg-slate-100 text-slate-600 ring-slate-200",
};

const statusStyle: Record<string, string> = {
  WAITING: "bg-amber-50 text-amber-700",
  IN_CONSULTATION: "bg-emerald-50 text-emerald-700",
  SERVED: "bg-slate-100 text-slate-600",
  SKIPPED: "bg-rose-50 text-rose-700",
};

export default function QueuePage() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      setError("");
      const { data } = await api.get("/queue");
      setEntries(data.entries || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Queue could not be loaded. Staff access may be required."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, status: string) {
    setUpdatingId(id);
    setError("");

    try {
      await api.patch(`/queue/${id}`, { status });
      await load();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to update queue entry."
      );
    } finally {
      setUpdatingId("");
    }
  }

  const waiting = entries.filter((entry) => entry.status === "WAITING");
  const consulting = entries.filter(
    (entry) => entry.status === "IN_CONSULTATION"
  );
  const served = entries.filter((entry) => entry.status === "SERVED");

  const visibleEntries =
    filter === "ALL"
      ? entries
      : entries.filter((entry) => entry.status === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9 md:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <Activity size={14} />
              HOSPITAL OPERATIONS
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Live patient queue
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/80">
              Monitor patient flow, manage consultation progress and keep the
              queue moving in the correct priority order.
            </p>
          </div>

          <button
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60 lg:self-auto"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh queue"}
          </button>
        </div>

        <div className="relative mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Waiting", value: waiting.length, icon: Clock3 },
            {
              label: "In consultation",
              value: consulting.length,
              icon: Stethoscope,
            },
            { label: "Served today", value: served.length, icon: CheckCircle2 },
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
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <section className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Queue management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {entries.length} queue entr{entries.length === 1 ? "y" : "ies"}{" "}
              recorded
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              ["ALL", "All entries"],
              ["WAITING", "Waiting"],
              ["IN_CONSULTATION", "In consultation"],
              ["SERVED", "Served"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  filter === value
                    ? "bg-teal-700 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex animate-pulse gap-4">
                <div className="h-10 w-10 rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleEntries.length ? (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Queue number</th>
                    <th className="px-6 py-4">Patient</th>
                    <th className="px-6 py-4">Department / doctor</th>
                    <th className="px-6 py-4">Priority</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEntries.map((entry) => (
                    <tr
                      key={entry._id}
                      className="transition hover:bg-teal-50/30"
                    >
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-800">
                          #{entry.queueNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">
                          {entry.patient?.fullName || "Patient"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-700">
                          {entry.department?.name || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {entry.doctor?.fullName || "Doctor not assigned"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                            priorityStyle[entry.priority] ||
                            "bg-slate-100 text-slate-600 ring-slate-200"
                          }`}
                        >
                          {entry.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            statusStyle[entry.status] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {entry.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <QueueAction
                          entry={entry}
                          updating={updatingId === entry._id}
                          onUpdate={update}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {visibleEntries.map((entry) => (
                <article key={entry._id} className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Queue number
                      </p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        #{entry.queueNumber}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        statusStyle[entry.status] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {entry.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {entry.patient?.fullName || "Patient"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {entry.department?.name || "Department not specified"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {entry.doctor?.fullName || "Doctor not assigned"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                        priorityStyle[entry.priority] ||
                        "bg-slate-100 text-slate-600 ring-slate-200"
                      }`}
                    >
                      {entry.priority} PRIORITY
                    </span>
                    <QueueAction
                      entry={entry}
                      updating={updatingId === entry._id}
                      onUpdate={update}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ClipboardList size={28} />
            </div>
            <h3 className="mt-5 font-bold text-slate-900">
              {filter === "ALL"
                ? "No queue entries yet"
                : `No ${filter.toLowerCase().replace(/_/g, " ")} entries`}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Queue entries will appear here when patients check in.
            </p>
          </div>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-700" />
        <p className="text-xs leading-5 text-amber-900/80">
          <strong>Clinical priority notice:</strong> Priority categories must be
          assigned by authorised clinical personnel. CareQueue does not
          diagnose patients or automatically perform clinical triage. Within
          each priority category, arrival time is used as the tie-breaker.
        </p>
      </div>
    </div>
  );
}

function QueueAction({
  entry,
  updating,
  onUpdate,
}: {
  entry: QueueEntry;
  updating: boolean;
  onUpdate: (id: string, status: string) => void;
}) {
  if (entry.status === "WAITING") {
    return (
      <button
        onClick={() => onUpdate(entry._id, "IN_CONSULTATION")}
        disabled={updating}
        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
      >
        <Play size={13} />
        {updating ? "Updating..." : "Start consultation"}
      </button>
    );
  }

  if (entry.status === "IN_CONSULTATION") {
    return (
      <button
        onClick={() => onUpdate(entry._id, "SERVED")}
        disabled={updating}
        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
        <Check size={14} />
        {updating ? "Updating..." : "Complete"}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
      <CheckCircle2 size={14} />
      No action required
    </span>
  );
}