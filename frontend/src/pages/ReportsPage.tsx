import { useCallback, useEffect, useState } from "react";
import {
  Download,
  RefreshCw,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Users,
  Clock3,
  CheckCircle2,
  FileSpreadsheet,
  Activity,
  AlertTriangle,
} from "lucide-react";
import { api } from "../lib/api";

type CountItem = { _id: string; count: number };

type Report = {
  range: { start: string; end: string };
  appointmentTotal: number;
  appointmentStatus: CountItem[];
  queueTotal: number;
  queueStatus: CountItem[];
  priorityBreakdown: CountItem[];
  servedCount: number;
  averageConsultationMinutes: number;
  measuredConsultations: number;
  registeredPatients: number | null;
};

function today() {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

export default function ReportsPage() {
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(today());
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/reports/operational", {
        params: { start, end },
      });
      setReport(data.report);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Could not generate report."
      );
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportCsv() {
    if (!report) return;

    const rows = [
      ["CareQueue Operational Report", ""],
      ["Start date", start],
      ["End date", end],
      ["Appointments", report.appointmentTotal],
      ["Queue check-ins", report.queueTotal],
      ["Patients served", report.servedCount],
      ["Average consultation minutes", report.averageConsultationMinutes],
      ["Consultations measured", report.measuredConsultations],
      [
        "Registered patients",
        report.registeredPatients ?? "Not available for this role",
      ],
      [],
      ["Appointment status", "Count"],
      ...report.appointmentStatus.map((x) => [x._id, x.count]),
      [],
      ["Queue status", "Count"],
      ...report.queueStatus.map((x) => [x._id, x.count]),
      [],
      ["Queue priority", "Count"],
      ...report.priorityBreakdown.map((x) => [x._id, x.count]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `carequeue-report-${start}-to-${end}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const sections = [
    {
      title: "Appointment status",
      description: "Appointment records by current status",
      items: report?.appointmentStatus || [],
      icon: CalendarDays,
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Queue status",
      description: "Patient queue activity by status",
      items: report?.queueStatus || [],
      icon: ClipboardList,
      color: "bg-teal-50 text-teal-700",
    },
    {
      title: "Priority distribution",
      description: "Queue entries by assigned priority",
      items: report?.priorityBreakdown || [],
      icon: Activity,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  const metrics = report
    ? [
        {
          label: "Appointments",
          value: report.appointmentTotal,
          icon: CalendarDays,
          color: "bg-blue-50 text-blue-700",
        },
        {
          label: "Queue check-ins",
          value: report.queueTotal,
          icon: ClipboardList,
          color: "bg-teal-50 text-teal-700",
        },
        {
          label: "Patients served",
          value: report.servedCount,
          icon: CheckCircle2,
          color: "bg-emerald-50 text-emerald-700",
        },
        {
          label: "Average consultation",
          value: `${report.averageConsultationMinutes} min`,
          icon: Clock3,
          color: "bg-violet-50 text-violet-700",
        },
        ...(report.registeredPatients === null
          ? []
          : [
              {
                label: "Registered patients",
                value: report.registeredPatients,
                icon: Users,
                color: "bg-amber-50 text-amber-700",
              },
            ]),
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <BarChart3 size={14} />
              ANALYTICS & INSIGHTS
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Operational reports
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/80">
              Understand appointment activity, queue operations and consultation
              performance across a selected reporting period.
            </p>
          </div>

          <button
            onClick={exportCsv}
            disabled={!report}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40 sm:self-auto"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CalendarDays size={19} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Reporting period</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose the date range for your operational report.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="block text-sm font-semibold text-slate-700">
            Start date
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              type="date"
              value={start}
              max={end}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            End date
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              type="date"
              value={end}
              min={start}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>

          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-800 disabled:opacity-60"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Generating..." : "Generate report"}
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-3xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : report ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Report overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Results for {new Date(`${start}T00:00:00`).toLocaleDateString()}{" "}
                – {new Date(`${end}T00:00:00`).toLocaleDateString()}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              Report generated
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-slate-500">
                      {metric.label}
                    </p>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.color}`}
                    >
                      <Icon size={19} />
                    </div>
                  </div>
                  <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                    {metric.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            {sections.map((section) => {
              const Icon = section.icon;
              const total = section.items.reduce(
                (sum, item) => sum + item.count,
                0
              );

              return (
                <section
                  key={section.title}
                  className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${section.color}`}
                    >
                      <Icon size={19} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {section.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {section.description}
                      </p>
                    </div>
                  </div>

                  {section.items.length ? (
                    <div className="mt-6 space-y-5">
                      {section.items.map((item) => {
                        const percentage = total
                          ? Math.round((item.count / total) * 100)
                          : 0;

                        return (
                          <div key={item._id}>
                            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                              <span className="font-medium text-slate-600">
                                {formatLabel(item._id)}
                              </span>
                              <span className="font-bold tabular-nums text-slate-900">
                                {item.count}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-teal-600 transition-all duration-500"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <p className="mt-1 text-right text-[10px] text-slate-400">
                              {percentage}% of total
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      No records in this date range.
                    </p>
                  )}
                </section>
              );
            })}
          </div>

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <FileSpreadsheet size={19} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">
                  Consultation measurement
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Additional information about recorded consultation durations.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Average consultation duration
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {report.averageConsultationMinutes} min
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Measured consultations
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {report.measuredConsultations}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Average consultation duration is calculated only from queue
              entries with both start and completion timestamps (
              {report.measuredConsultations} measured). It is an operational
              measurement, not a clinical performance assessment.
            </p>
          </section>
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <BarChart3 size={28} />
          </div>
          <h3 className="mt-5 font-bold text-slate-900">
            No report to display
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Select a date range and generate a report to view operational data.
          </p>
        </div>
      )}
    </div>
  );
}