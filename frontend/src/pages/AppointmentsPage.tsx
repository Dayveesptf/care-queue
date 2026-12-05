
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Plus,
  CalendarDays,
  Clock3,
  Search,
  X,
  Stethoscope,
  Building2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  CalendarCheck,
  RefreshCw
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Appointment, Department, Doctor } from "../types";

type StatusFilter = "ALL" | "BOOKED" | "CHECKED_IN" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

const statusStyles: Record<string, string> = {
  BOOKED: "bg-blue-50 text-blue-700 ring-blue-600/10",
  CHECKED_IN: "bg-amber-50 text-amber-700 ring-amber-600/10",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-600/10",
  NO_SHOW: "bg-slate-100 text-slate-600 ring-slate-500/10"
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

export default function AppointmentsPage() {
  const { user } = useAuth();

  const [items, setItems] = useState<Appointment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);

  const [form, setForm] = useState({
    department: "",
    doctor: "",
    scheduledAt: "",
    reason: ""
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState("");

  const canBook = ["PATIENT", "RECEPTIONIST", "ADMIN"].includes(user?.role || "");

  async function loadAppointments() {
    const response = await api.get("/appointments");
    setItems(response.data.appointments || []);
  }

  useEffect(() => {
    let active = true;

    async function loadPage() {
      setLoading(true);
      setError("");

      try {
        const [appointmentsResponse, departmentsResponse, doctorsResponse] =
          await Promise.all([
            api.get("/appointments"),
            api.get("/departments"),
            api.get("/departments/doctors")
          ]);

        if (!active) return;

        setItems(appointmentsResponse.data.appointments || []);
        setDepartments(departmentsResponse.data.departments || []);
        setDoctors(doctorsResponse.data.doctors || []);
      } catch {
        if (active) {
          setError("We couldn't load your appointment information. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPage();

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      await api.post("/appointments", form);

      setMessage("Your appointment has been booked successfully.");
      setForm({
        department: "",
        doctor: "",
        scheduledAt: "",
        reason: ""
      });

      await loadAppointments();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "We couldn't book this appointment. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function cancel(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setCancellingId(id);

    try {
      await api.patch(`/appointments/${id}/status`, {
        status: "CANCELLED"
      });

      setMessage("Appointment cancelled successfully.");
      await loadAppointments();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "Unable to cancel this appointment."
      );
    } finally {
      setCancellingId("");
    }
  }

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter(appointment => {
      const matchesStatus =
        statusFilter === "ALL" || appointment.status === statusFilter;

      const searchableText = [
        appointment.patient?.fullName,
        appointment.doctor?.fullName,
        appointment.department?.name,
        appointment.reason,
        appointment.status
      ].filter(Boolean).join(" ").toLowerCase();

      return matchesStatus && searchableText.includes(query);
    });
  }, [items, search, statusFilter]);

  const bookedCount = items.filter(item => item.status === "BOOKED").length;
  const checkedInCount = items.filter(item => item.status === "CHECKED_IN").length;
  const completedCount = items.filter(item => item.status === "COMPLETED").length;

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#082f35] via-[#075b5b] to-[#087f78] p-6 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-teal-300/10 blur-2xl" />
        <div className="absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-emerald-300/10 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-100">
              <CalendarDays size={14} />
              Appointment centre
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Appointments
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-teal-50/75">
              Manage hospital visits, coordinate schedules and keep every
              appointment organised.
            </p>
          </div>

          <div className="flex h-20 w-20 items-center justify-center self-start rounded-[26px] border border-white/15 bg-white/10 md:self-center">
            <CalendarCheck size={38} className="text-teal-200" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Booked",
            value: bookedCount,
            icon: CalendarDays,
            color: "text-blue-700",
            bg: "bg-blue-50"
          },
          {
            label: "Checked in",
            value: checkedInCount,
            icon: Clock3,
            color: "text-amber-700",
            bg: "bg-amber-50"
          },
          {
            label: "Completed",
            value: completedCount,
            icon: CheckCircle2,
            color: "text-emerald-700",
            bg: "bg-emerald-50"
          }
        ].map(stat => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <span className={`rounded-xl p-2.5 ${stat.bg} ${stat.color}`}>
                <stat.icon size={19} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {canBook && (
        <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Plus size={22} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Book an appointment</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Complete the details below to schedule a hospital visit.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                <Building2 size={15} className="text-teal-700" />
                Department
              </span>
              <select
                className="field"
                value={form.department}
                onChange={event => setForm({ ...form, department: event.target.value })}
                required
              >
                <option value="">Select department</option>
                {departments.map(department => (
                  <option key={department._id} value={department._id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                <Stethoscope size={15} className="text-teal-700" />
                Doctor
              </span>
              <select
                className="field"
                value={form.doctor}
                onChange={event => setForm({ ...form, doctor: event.target.value })}
                required
              >
                <option value="">Select doctor</option>
                {doctors.map(doctor => (
                  <option key={doctor._id} value={doctor._id}>
                    {doctor.fullName}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                <CalendarDays size={15} className="text-teal-700" />
                Date and time
              </span>
              <input
                className="field"
                type="datetime-local"
                min={new Date().toISOString().slice(0, 16)}
                value={form.scheduledAt}
                onChange={event => setForm({ ...form, scheduledAt: event.target.value })}
                required
              />
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600">
                <AlertCircle size={15} className="text-teal-700" />
                Reason for visit
              </span>
              <input
                className="field"
                value={form.reason}
                onChange={event => setForm({ ...form, reason: event.target.value })}
                placeholder="Briefly describe the reason for your visit"
                maxLength={500}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:col-span-2">
              <p className="text-xs text-slate-400">
                Please confirm your details before booking.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-800/15 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}
                {submitting ? "Booking..." : "Book appointment"}
              </button>
            </div>
          </form>
        </section>
      )}

      {(message || error) && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            error
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {error ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{error || message}</span>
          <button
            onClick={() => {
              setError("");
              setMessage("");
            }}
            className="ml-auto"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
              Appointment history
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and manage your appointment records.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="field pl-9 sm:w-56"
                placeholder="Search appointments..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            <select
              className="field sm:w-44"
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value as StatusFilter)}
            >
              <option value="ALL">All statuses</option>
              <option value="BOOKED">Booked</option>
              <option value="CHECKED_IN">Checked in</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="NO_SHOW">No show</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-14 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin text-teal-700" />
            Loading appointments...
          </div>
        ) : filteredAppointments.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Appointment</th>
                    <th className="px-6 py-4">Patient</th>
                    <th className="px-6 py-4">Doctor</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredAppointments.map(appointment => (
                    <tr
                      key={appointment._id}
                      className="transition hover:bg-teal-50/30"
                    >
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-800">
                          {formatDate(appointment.scheduledAt)}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                          <Clock3 size={12} />
                          {formatTime(appointment.scheduledAt)}
                        </p>
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-700">
                        {appointment.patient?.fullName || "—"}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {appointment.doctor?.fullName || "—"}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {appointment.department?.name || "—"}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                            statusStyles[appointment.status] ||
                            "bg-slate-100 text-slate-600 ring-slate-500/10"
                          }`}
                        >
                          {appointment.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {["BOOKED", "CHECKED_IN"].includes(appointment.status) ? (
                          <button
                            onClick={() => cancel(appointment._id)}
                            disabled={cancellingId === appointment._id}
                            className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {cancellingId === appointment._id
                              ? "Cancelling..."
                              : "Cancel"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
              Showing {filteredAppointments.length} of {items.length} appointments
            </div>
          </>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarDays size={25} />
            </div>
            <h3 className="mt-4 font-bold text-slate-800">
              No appointments found
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              {search || statusFilter !== "ALL"
                ? "Try changing your search or status filter."
                : "Your appointment records will appear here."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
