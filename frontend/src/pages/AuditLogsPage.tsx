
import { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
  Activity,
  Clock3,
  UserRound,
  FileText
} from "lucide-react";
import { api } from "../lib/api";

type Log = {
  _id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  description: string;
  ipAddress?: string;
  createdAt: string;
};

const actionStyle = (action: string) => {
  const value = action.toLowerCase();

  if (value.includes("delete") || value.includes("cancel")) {
    return "bg-rose-50 text-rose-700";
  }

  if (value.includes("create") || value.includes("register")) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (value.includes("login")) {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-amber-50 text-amber-700";
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  async function loadLogs() {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get(`/audit-logs?page=${page}&limit=30`);
      setLogs(data.logs || []);
      setPages(Math.max(1, data.pages || 1));
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "Could not load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, [page]);

  const filteredLogs = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return logs;

    return logs.filter(log =>
      [
        log.actorName,
        log.actorRole,
        log.action,
        log.entityType,
        log.description,
        log.entityId
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [logs, search]);

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#082f35] via-[#075b5b] to-[#087f78] p-6 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-teal-300/10 blur-2xl" />

        <div className="relative flex items-center justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-100">
              <ShieldCheck size={14} />
              Security and accountability
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Audit trail
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-teal-50/75">
              Monitor important activities and maintain a transparent record
              of actions performed across CareQueue.
            </p>
          </div>

          <div className="hidden h-20 w-20 items-center justify-center rounded-[26px] border border-white/15 bg-white/10 sm:flex">
            <ShieldCheck size={38} className="text-teal-200" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Records on this page
            </p>
            <span className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
              <Activity size={19} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {logs.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Current page
            </p>
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
              <FileText size={19} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {page}
            <span className="ml-2 text-base font-semibold text-slate-400">
              / {pages}
            </span>
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Activity records
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              System activity, user actions and record changes.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="field pl-9"
                placeholder="Search activity..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            <button
              onClick={loadLogs}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-3 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              aria-label="Refresh audit logs"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin text-teal-700" />
            Loading activity records...
          </div>
        ) : filteredLogs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-6 py-4">Date and time</th>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Record</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(log => (
                  <tr
                    key={log._id}
                    className="align-top transition hover:bg-teal-50/30"
                  >
                    <td className="whitespace-nowrap px-6 py-5">
                      <div className="flex items-center gap-2 font-semibold text-slate-700">
                        <Clock3 size={14} className="text-slate-400" />
                        {new Date(log.createdAt).toLocaleDateString("en-NG", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric"
                        })}
                      </div>
                      <p className="mt-1 pl-6 text-xs text-slate-400">
                        {new Date(log.createdAt).toLocaleTimeString("en-NG", {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <UserRound size={16} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">
                            {log.actorName}
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {log.actorRole}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold tracking-wide ${actionStyle(log.action)}`}
                      >
                        {log.action.replace(/_/g, " ")}
                      </span>
                    </td>

                    <td className="max-w-sm px-6 py-5 leading-6 text-slate-600">
                      {log.description}
                    </td>

                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-700">
                        {log.entityType}
                      </p>
                      {log.entityId && (
                        <p className="mt-1 max-w-[150px] truncate font-mono text-[10px] text-slate-400">
                          {log.entityId}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ShieldCheck size={25} />
            </div>
            <h3 className="mt-4 font-bold text-slate-800">
              No activity records found
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              {search
                ? "Try another search term."
                : "System activities will appear here as users interact with CareQueue."}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs text-slate-400">
            Page {page} of {pages} · {logs.length} records loaded
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage(current => current - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            <button
              disabled={page >= pages || loading}
              onClick={() => setPage(current => current + 1)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#082f35] px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
