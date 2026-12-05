import { useEffect, useState, type FormEvent } from "react";
import {
  UserPlus,
  Users,
  UserCheck,
  UserX,
  Stethoscope,
  Building2,
  ShieldCheck,
  Mail,
  Phone,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertTriangle,
  UserRound,
  Power,
} from "lucide-react";
import { api } from "../lib/api";

type StaffRole = "DOCTOR" | "RECEPTIONIST" | "ADMIN";

type StaffMember = {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  phone?: string;
  role: StaffRole;
  isActive: boolean;
};

type Department = {
  _id: string;
  name: string;
  description?: string;
};

const roleStyles: Record<StaffRole, string> = {
  DOCTOR: "bg-teal-50 text-teal-800",
  RECEPTIONIST: "bg-blue-50 text-blue-700",
  ADMIN: "bg-violet-50 text-violet-700",
};

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [departmentSaving, setDepartmentSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    role: "DOCTOR" as StaffRole,
  });

  const loadStaff = async () => {
    setLoading(true);

    try {
      const { data } = await api.get("/staff");
      setStaff(data.staff || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load staff accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const { data } = await api.get("/departments");
      setDepartments(data.departments || []);
    } catch {
      // Department list is supplementary to staff management.
    }
  };

  useEffect(() => {
    void loadStaff();
    void loadDepartments();
  }, []);

  const createStaff = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      await api.post("/staff", form);
      setForm({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        role: "DOCTOR",
      });
      setMessage("Staff account created successfully.");
      await loadStaff();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Could not create staff account."
      );
    } finally {
      setSaving(false);
    }
  };

  const createDepartment = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setDepartmentSaving(true);

    try {
      await api.post("/departments", departmentForm);
      setDepartmentForm({ name: "", description: "" });
      setMessage("Department created successfully.");
      await loadDepartments();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Could not create department."
      );
    } finally {
      setDepartmentSaving(false);
    }
  };

  const toggleStatus = async (member: StaffMember) => {
    const memberId = member._id || member.id;

    setError("");
    setMessage("");
    setUpdatingId(memberId);

    try {
      await api.patch(`/staff/${memberId}/status`, {
        isActive: !member.isActive,
      });

      setMessage(
        `${member.fullName}'s account has been ${
          member.isActive ? "deactivated" : "activated"
        }.`
      );

      await loadStaff();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Could not update this account."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const activeStaff = staff.filter((member) => member.isActive);
  const doctors = staff.filter((member) => member.role === "DOCTOR");
  const receptionists = staff.filter(
    (member) => member.role === "RECEPTIONIST"
  );

  const visibleStaff =
    filter === "ALL"
      ? staff
      : filter === "ACTIVE"
        ? staff.filter((member) => member.isActive)
        : filter === "INACTIVE"
          ? staff.filter((member) => !member.isActive)
          : staff.filter((member) => member.role === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9 md:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <ShieldCheck size={14} />
              ADMINISTRATION
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Staff management
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/80">
              Manage hospital staff accounts, control account access and
              organise hospital departments.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-medium text-teal-50/75">
              Total staff accounts
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {staff.length}
            </p>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Active staff", value: activeStaff.length },
            { label: "Doctors", value: doctors.length },
            { label: "Receptionists", value: receptionists.length },
            { label: "Departments", value: departments.length },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm"
            >
              <p className="text-xs font-medium text-teal-50/75">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {(message || error) && (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {error ? (
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          )}
          {error || message}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <UserPlus size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Create staff account
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Add a doctor, receptionist or administrator.
              </p>
            </div>
          </div>

          <form onSubmit={createStaff} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Full name
                <input
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  placeholder="Staff full name"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Email address
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  placeholder="name@hospital.com"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Temporary password
                <input
                  required
                  minLength={8}
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  placeholder="At least 8 characters"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Phone number
                <input
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  placeholder="080..."
                />
              </label>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Account role
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value as StaffRole,
                  })
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              >
                <option value="DOCTOR">Doctor</option>
                <option value="RECEPTIONIST">Receptionist</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </label>

            <button
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              <UserPlus size={17} />
              {saving ? "Creating account..." : "Create staff account"}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" />
            Share temporary passwords securely and ask staff to use a unique
            password. Do not send passwords through public channels.
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Building2 size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Hospital departments
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Create and view available departments.
              </p>
            </div>
          </div>

          <form onSubmit={createDepartment} className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Department name
              <input
                required
                value={departmentForm.name}
                onChange={(e) =>
                  setDepartmentForm({
                    ...departmentForm,
                    name: e.target.value,
                  })
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                placeholder="e.g. Cardiology"
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Description{" "}
              <span className="font-normal text-slate-400">(optional)</span>
              <textarea
                rows={3}
                value={departmentForm.description}
                onChange={(e) =>
                  setDepartmentForm({
                    ...departmentForm,
                    description: e.target.value,
                  })
                }
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                placeholder="Brief department description"
              />
            </label>

            <button
              disabled={departmentSaving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              <Plus size={17} />
              {departmentSaving ? "Adding department..." : "Add department"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Existing departments
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                {departments.length}
              </span>
            </div>

            {departments.length ? (
              <div className="flex flex-wrap gap-2">
                {departments.map((department) => (
                  <span
                    key={department._id}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <Building2 size={13} className="text-teal-700" />
                    {department.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No departments created yet.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
              <Users size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Staff directory
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {staff.length} staff account{staff.length === 1 ? "" : "s"}{" "}
                registered
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {[
                ["ALL", "All"],
                ["DOCTOR", "Doctors"],
                ["RECEPTIONIST", "Receptionists"],
                ["ADMIN", "Admins"],
                ["ACTIVE", "Active"],
                ["INACTIVE", "Inactive"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${
                    filter === value
                      ? "bg-white text-teal-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                void loadStaff();
                void loadDepartments();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex animate-pulse items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleStaff.length ? (
          <div className="divide-y divide-slate-100">
            {visibleStaff.map((member) => {
              const memberId = member._id || member.id;
              const isUpdating = updatingId === memberId;

              return (
                <article
                  key={memberId}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between md:px-6"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
                      {member.role === "DOCTOR" ? (
                        <Stethoscope size={21} />
                      ) : member.role === "RECEPTIONIST" ? (
                        <UserRound size={21} />
                      ) : (
                        <ShieldCheck size={21} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {member.fullName}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            roleStyles[member.role] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-col gap-1.5 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:gap-x-4">
                        <span className="inline-flex items-center gap-1.5 break-all">
                          <Mail size={13} className="shrink-0" />
                          {member.email}
                        </span>
                        {member.phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone size={13} />
                            {member.phone}
                          </span>
                        )}
                      </div>

                      <div className="mt-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            member.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              member.isActive
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {member.isActive ? "Active account" : "Inactive account"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => void toggleStatus(member)}
                    disabled={isUpdating}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      member.isActive
                        ? "border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                        : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    {member.isActive ? (
                      <UserX size={15} />
                    ) : (
                      <UserCheck size={15} />
                    )}
                    {isUpdating
                      ? "Updating..."
                      : member.isActive
                        ? "Deactivate account"
                        : "Activate account"}
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users size={28} />
            </div>
            <h3 className="mt-5 font-bold text-slate-900">
              No staff accounts found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              There are no staff accounts matching this filter.
            </p>
          </div>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <Power size={17} className="mt-0.5 shrink-0 text-slate-500" />
        <p className="text-xs leading-5 text-slate-500">
          Deactivating a staff account changes its access status. It does not
          delete the staff member or their existing records.
        </p>
      </div>
    </div>
  );
}