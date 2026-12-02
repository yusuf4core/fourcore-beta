import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/fc/auth-store";
import { useDemo } from "@/lib/fc/store";
import { getTeamNotifications, readTeamNotifications } from "@/lib/fc/notification.functions";
import type { AppNotification } from "@/lib/fc/notifications";

export function TeamNotifications() {
  const readyFor = useAuth((s) => s.cloudReadyFor);
  const userId = useAuth((s) => s.user?.id);
  const load = useServerFn(getTeamNotifications);
  const mark = useServerFn(readTeamNotifications);
  useEffect(() => {
    if (!userId || readyFor !== userId) return;
    let active = true;
    const refresh = async () => {
      try {
        const rows = await load();
        if (!active) return;
        const current = useDemo.getState().notifications;
        const team: AppNotification[] = rows.map((r) => ({ id: r.id, type: r.type === "admin-alert" ? "admin-alert" : r.type === "group_invite" ? "group-invite" : r.type === "group_leader" ? "group-leader" : "issue-reply", category: r.type.startsWith("group_") ? "social" : "coach", title: r.title, body: r.body, route: r.type === "admin-alert" ? "/admin" : r.type.startsWith("group_") ? "/squad" : "/profile", createdAt: r.created_at, read: Boolean(r.read_at) || current.some((n) => n.id === r.id && n.read), server: true }));
        useDemo.setState({ notifications: [...team, ...current.filter((n) => !n.server)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60) });
      } catch { /* refresh on next opening */ }
    };
    void refresh();
    const poll = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 20000);
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    const unsubscribe = useDemo.subscribe((state, previous) => {
      const ids = state.notifications.filter((n) => n.server && n.read && previous.notifications.some((p) => p.id === n.id && !p.read)).map((n) => n.id);
      if (ids.length) void mark({ data: { ids } }).catch(() => undefined);
    });
    return () => { active = false; clearInterval(poll); window.removeEventListener("focus", focus); unsubscribe(); };
  }, [userId, readyFor]);
  return null;
}