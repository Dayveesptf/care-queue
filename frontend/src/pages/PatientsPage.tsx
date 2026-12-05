import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
  UserRound,
  UserPlus,
} from "lucide-react";
import { api } from "../lib/api";

interface Patient {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  createdAt: string;
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  async function loadPatients() {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/patients");
      setPatients(data.patients || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load patient records. Staff access may be required."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return patients;

    return patients.filter(
      (patient) =>
        patient.fullName.toLowerCase().includes(query) ||
        patient.email.toLowerCase().includes(query) ||
        (patient.phone || "").toLowerCase().includes(query)
    );
  }, [patients, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <Users size={14} />
              PATIENT DIRECTORY
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Patient records
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/80">
              View and search registered patient accounts from one organised
              directory.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-medium text-teal-50/75">
              Registered patients
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {patients.length}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Registered patients
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredPatients.length} of {patients.length} patient records
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 sm:w-72">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or phone..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              />
            </div>
            <button
              onClick={() => void loadPatients()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex animate-pulse items-center gap-4">
                <div className="h-11 w-11 rounded-full bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPatients.length ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Patient</th>
                    <th className="px-6 py-4">Contact information</th>
                    <th className="px-6 py-4">Phone</th>
                    <th className="px-6 py-4">Date registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPatients.map((patient) => (
                    <tr
                      key={patient._id}
                      className="transition hover:bg-teal-50/30"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-800">
                            {patient.fullName
                              .split(" ")
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                          </div>
                          <span className="font-semibold text-slate-800">
                            {patient.fullName}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {patient.email}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {patient.phone || "Not provided"}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(patient.createdAt).toLocaleDateString(
                          undefined,
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 md:hidden">
              {filteredPatients.map((patient) => (
                <article key={patient._id} className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-800">
                      {patient.fullName
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-slate-900">
                        {patient.fullName}
                      </h3>
                      <p className="mt-1 flex items-center gap-2 break-all text-xs text-slate-500">
                        <Mail size={13} className="shrink-0" />
                        {patient.email}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <Phone size={13} />
                        {patient.phone || "Phone not provided"}
                      </p>
                      <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                        <CalendarDays size={13} />
                        Registered{" "}
                        {new Date(patient.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              {search ? <Search size={27} /> : <UserRound size={27} />}
            </div>
            <h3 className="mt-5 font-bold text-slate-900">
              {search ? "No matching patients" : "No patient records yet"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try another name, email address or phone number."
                : "Registered patient accounts will appear here."}
            </p>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="mt-4 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <UserPlus size={14} />
        Patient records are retrieved from the CareQueue patient directory.
      </div>
    </div>
  );
}