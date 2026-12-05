import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  RefreshCw,
  CalendarDays,
  ClipboardList,
  Info,
  Inbox,
  Circle,
} from "lucide-react";
import { api } from "../lib/api";

type Notice = {
  _id: string;
  title: string;
  message: string;
  type: string;
  readAt?: string | null;
  createdAt: string;
};

const typeConfig: Record<
  string,
  { icon: typeof Bell; color: string; label: string }
> = {
  APPOINTMENT: {
    icon: CalendarDays,
    color: "bg-blue-50 text-blue-700",
    label: "Appointment",
  },
  QUEUE: {
    icon: ClipboardList,
    color: "bg-teal-50 text-teal-700",
    label: "Queue update",
  },
  SYSTEM: {
    icon: Info,
    color: "bg-violet-50 text-violet-700",
    label: "System",
  },
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      setError("");
      const { data } = await api.get("/notifications?limit=50");
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch (e: any) {
      setError(
        e.response?.data?.message || "Could not load notifications."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function markRead(id: string) {
    const selected = items.find((item) => item._id === id);
    if (!selected || selected.readAt) return;

    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((current) =>
        current.map((item) =>
          item._id === id
            ? { ...item, readAt: new Date().toISOString() }
            : item
        )
      );
      setUnread((value) => Math.max(0, value - 1));
    } catch (e: any) {
      setError(
        e.response?.data?.message || "Could not update notification."
      );
    }
  }

  async function markAllRead() {
    if (!unread) return;

    try {
      await api.patch("/notifications/read-all");
      setItems((current) =>
        current.map((item) => ({
          ...item,
          readAt: item.readAt || new Date().toISOString(),
        }))
      );
      setUnread(0);
    } catch (e: any) {
      setError(
        e.response?.data?.message || "Could not update notifications."
      );
    }
  }

  const visibleItems =
    filter === "UNREAD" ? items.filter((item) => !item.readAt) : items;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#073f42] via-[#075b5b] to-[#0b7770] px-6 py-8 text-white shadow-xl shadow-teal-950/10 md:px-9">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[32px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <Bell size={14} />
              CAREQUEUE UPDATES
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Notifications
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-teal-50/80">
              Stay informed about appointments, queue progress and important
              system updates.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-medium text-teal-50/75">
              Unread notifications
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{unread}</p>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Your activity feed
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {items.length} notification{items.length === 1 ? "" : "s"} received
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => void load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
            <button
              onClick={() => void markAllRead()}
              disabled={!unread}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck size={16} />
              Mark all read
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 md:px-6">
          {(["ALL", "UNREAD"] as const).map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                filter === value
                  ? "bg-teal-50 text-teal-800"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              {value === "ALL" ? "All notifications" : `Unread (${unread})`}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex animate-pulse gap-4">
                <div className="h-11 w-11 rounded-2xl bg-slate-100" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-3/4 rounded bg-slate-100" />
                  <div className="h-3 w-1/4 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleItems.length ? (
          <div className="divide-y divide-slate-100">
            {visibleItems.map((item) => {
              const config =
                typeConfig[item.type] || typeConfig.SYSTEM;
              const Icon = config.icon;

              return (
                <article
                  key={item._id}
                  className={`group flex gap-4 px-5 py-5 transition hover:bg-slate-50/80 md:px-6 ${
                    !item.readAt ? "bg-teal-50/30" : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${config.color}`}
                  >
                    <Icon size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      {!item.readAt && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-800">
                          <Circle size={6} fill="currentColor" />
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">
                      {item.message}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>{config.label}</span>
                      <span className="h-1 w-1 rounded-full bg-slate-300" />
                      <span>
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {!item.readAt && (
                    <button
                      onClick={() => void markRead(item._id)}
                      className="self-center whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-50"
                    >
                      Mark read
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Inbox size={29} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">
              {filter === "UNREAD"
                ? "No unread notifications"
                : "You're all caught up"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {filter === "UNREAD"
                ? "You've read all your notifications. You're up to date."
                : "New appointment confirmations and queue updates will appear here."}
            </p>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-slate-400">
        CareQueue checks for new notifications every 20 seconds while this page
        is open.
      </p>
    </div>
  );
}