import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  ClipboardList,
  LogOut,
  Users,
  UserCog,
  Ticket,
  BarChart3,
  Bell,
  ShieldCheck,
  Menu,
  X,
  ChevronRight,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { to: "/", label: "Overview", icon: Activity },
    { to: "/appointments", label: "Appointments", icon: CalendarDays },
    ...(user?.role === "PATIENT"
      ? [{ to: "/my-queue", label: "My queue", icon: Ticket }]
      : [{ to: "/queue", label: "Live queue", icon: ClipboardList }]),
    ...(user?.role === "ADMIN" || user?.role === "RECEPTIONIST"
      ? [{ to: "/patients", label: "Patients", icon: Users }]
      : []),
    ...(user?.role === "ADMIN"
      ? [{ to: "/staff", label: "Staff management", icon: UserCog }]
      : []),
    ...(user?.role === "ADMIN" ||
    user?.role === "RECEPTIONIST" ||
    user?.role === "DOCTOR"
      ? [{ to: "/reports", label: "Reports", icon: BarChart3 }]
      : []),
    { to: "/notifications", label: "Notifications", icon: Bell },
    ...(user?.role === "ADMIN"
      ? [{ to: "/audit-logs", label: "Audit trail", icon: ShieldCheck }]
      : [])
  ];

  const initials = user?.fullName
    ?.split(" ")
    .map(part => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function signOut() {
    logout();
    navigate("/login");
  }

  const SidebarContent = () => (
    <>
      <div className="flex items-center gap-3 px-5 py-6">
        <img
          src="/logo2.svg"
          alt="CareQueue"
          className="h-11 w-11 rounded-2xl"
        />
        <div>
          <p className="text-lg font-extrabold tracking-tight text-white">
            CareQueue
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-300">
            Hospital management
          </p>
        </div>
      </div>

      <div className="px-5 pb-3 pt-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Workspace
        </p>
      </div>

      <nav className="space-y-1 px-3">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-teal-500/15 text-teal-300 shadow-sm ring-1 ring-teal-400/20"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon size={19} strokeWidth={1.8} />
            <span className="flex-1">{label}</span>
            <ChevronRight
              size={15}
              className="opacity-0 transition group-hover:opacity-50"
            />
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto px-3 pb-5 pt-8">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-700 text-sm font-bold text-white">
              {initials || "CQ"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.fullName}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                {user?.role?.replace("_", " ")}
              </p>
            </div>
          </div>

          <button
            onClick={signOut}
            className="mt-4 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>

        <p className="mt-5 text-center text-[10px] text-slate-600">
          CareQueue · Hospital operations
        </p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f4f7f8] lg:flex">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[265px] flex-col bg-[#082f35] lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile navigation */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-lg lg:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/carequeue-logo.svg"
            alt="CareQueue"
            className="h-9 w-9 rounded-xl"
          />
          <span className="font-extrabold tracking-tight text-slate-900">
            CareQueue
          </span>
        </div>

        <button
          onClick={() => setMobileMenuOpen(value => !value)}
          className="rounded-xl border border-slate-200 p-2 text-slate-700"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-[#082f35] lg:hidden">
          <div className="flex h-full flex-col overflow-y-auto">
            <div className="flex justify-end px-4 pt-4">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-white/10 p-2 text-white"
                aria-label="Close navigation"
              >
                <X size={20} />
              </button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main workspace */}
      <main className="min-w-0 flex-1 lg:ml-[265px]">
        <header className="sticky top-0 z-30 hidden h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 backdrop-blur-xl lg:flex">
          <div>
            <p className="text-sm font-bold text-slate-800">
              Hospital operations
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Patient care coordination and management
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 xl:flex">
              <Search size={15} className="text-slate-400" />
              <span className="text-xs text-slate-400">
                CareQueue workspace
              </span>
            </div>

            <button
              onClick={() => navigate("/notifications")}
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800 ring-2 ring-teal-100">
                {initials || "CQ"}
              </div>
              <div>
                <p className="max-w-[170px] truncate text-sm font-bold text-slate-800">
                  {user?.fullName}
                </p>
                <p className="text-[11px] capitalize text-slate-400">
                  {user?.role?.toLowerCase()}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto min-h-[calc(100vh-76px)] max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>

        <footer className="border-t border-slate-200/70 px-6 py-5 text-center text-[11px] text-slate-400">
          CareQueue · Smart hospital management for better care
        </footer>
      </main>
    </div>
  );
}