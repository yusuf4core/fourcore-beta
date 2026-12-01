import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FourAppIcon } from "./Brand";
import { BellIcon } from "./icons";
import { Chip, F, Sheet } from "./ui";
import { todayKey } from "@/lib/fc/data";
import {
  NOTIF_TYPE_LABELS,
  buildNotification,
  type NotifBuildState,
  type NotifType,
} from "@/lib/fc/notifications";
import { getWeekSchedule, programmeById } from "@/lib/fc/programmes";
import { initialData, useDemo, useTodayTotals, userAge } from "@/lib/fc/store";
import { sessionDisplayName } from "@/lib/fc/simple";
import { dateKeyFrom, rankedLeague, xpEarnedOnDate } from "@/lib/fc/game";

function relativeTime(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function useNotifBuildState(): NotifBuildState {
  const s = useDemo();
  const fuel = useTodayTotals();
  const prog = programmeById(s.programmeId);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutKey = cutoff.toISOString().slice(0, 10);
  const sessionsThisWeek = s.workoutLog.filter((w) => w.date >= cutKey).length;
  const schedule = getWeekSchedule(prog, s.workoutLog, s.programmeWeek);
  const nextDay = schedule.todaySession ?? schedule.nextSession;
  const isRestToday = !schedule.todaySession;
  const todayKey = dateKeyFrom(Date.now(), s.game.dayOffset);
  const rank = rankedLeague(s.game.leagueMembers).find((m) => m.isUser)?.rank ?? 6;
  const simple = !s.advancedStats;
  const nextSessionName = nextDay ? sessionDisplayName(nextDay.id, nextDay.title, simple) : "Full body";
  const nextSessionTime = nextDay ? (s.sessionTimes[nextDay.id] ?? s.usualTrainingTime) : s.usualTrainingTime;
  return {
    total: fuel.total,
    targets: fuel.targets,
    waterMl: fuel.waterMl,
    points: s.points,
    foundersClaimed: s.foundersClaimed,
    sessionsThisWeek,
    trainingDaysGoal: s.profile.trainingDays,
    age: userAge(s.dob),
    nextSessionName,
    nextSessionTime,
    isRestToday,
    streakDays: s.game.streakDays,
    xpToday: xpEarnedOnDate(s.game, todayKey),
    leagueRank: rank,
    leagueTier: s.game.leagueTier,
  };
}

export function NotificationInboxSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDemo();
  const nav = useNavigate();
  const unread = s.notifications.filter((n) => !n.read).length;

  return (
    <Sheet open={open} onClose={onClose} title="Inbox">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span style={{ ...F.sub }}>
          {unread > 0 ? `${unread} unread` : "All caught up"}
        </span>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => s.markAllNotificationsRead()}
            style={{ minHeight: 44, border: 0, background: "transparent", color: "var(--fc-accent-text)", fontWeight: 600, fontSize: 14, padding: "4px 8px" }}
          >
            Mark all read
          </button>
        )}
      </div>
      {s.notifications.length === 0 ? (
        <div style={{ ...F.body, color: "var(--fc-text-muted)", padding: "12px 0" }}>
          No messages yet. Fuel, training and reward updates land here.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {s.notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                s.markNotificationRead(n.id);
                onClose();
                void nav({ to: n.route });
              }}
              style={{
                textAlign: "left",
                padding: 14,
                borderRadius: 12,
                border: 0,
                background: n.read ? "var(--fc-surface-2)" : "var(--fc-accent-soft)",
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <FourAppIcon size={34} />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{n.title}</span>
                  <span style={{ ...F.ocr, color: "var(--fc-text-muted)", flexShrink: 0 }}>{relativeTime(n.createdAt)}</span>
                </div>
                <div style={{ fontSize: 14, color: "var(--fc-text-muted)", lineHeight: 1.45 }}>{n.body}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                  <Chip color="#5802ae">{n.category.charAt(0).toUpperCase() + n.category.slice(1)}</Chip>
                  {!n.read && <Chip color="#eb0448">New</Chip>}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

export function NotificationBell() {
  const s = useDemo();
  const [open, setOpen] = useState(false);
  const unread = s.notifications.filter((n) => !n.read).length;

  return (
    <>
      <button
        type="button"
        className="fc-bell-btn"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        onClick={() => setOpen(true)}
        style={{
          position: "relative",
          borderRadius: 999,
          border: "1px solid rgba(255, 255, 255, 0.32)",
          background: "rgba(255, 255, 255, 0.06)",
          color: "#ffffff",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <BellIcon size={20} />
        {unread > 0 && unread <= 9 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 9,
              right: 9,
              width: 10,
              height: 10,
              borderRadius: 999,
              background: "#eb0448",
              border: "2px solid #000000",
            }}
          />
        )}
        {unread > 9 && (
          <span
            style={{
              position: "absolute",
              top: 4,
              right: 4,
              padding: "0 4px",
              borderRadius: 999,
              background: "#eb0448",
              color: "#ffffff",
              fontFamily: "var(--fc-font-body)",
              fontVariantNumeric: "tabular-nums",
              fontSize: 13,
              minWidth: 20,
              height: 20,
              lineHeight: "20px",
              textAlign: "center",
            }}
          >
            9+
          </span>
        )}
      </button>

      <NotificationInboxSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function PushBanner() {
  const banner = useDemo((s) => s.activeBanner);
  const dismiss = useDemo((s) => s.dismissBanner);
  const markRead = useDemo((s) => s.markNotificationRead);
  const nav = useNavigate();

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => dismiss(), 7000);
    return () => window.clearTimeout(t);
  }, [banner, dismiss]);

  if (!banner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: "max(12px, env(safe-area-inset-top))",
        left: "50%",
        transform: "translateX(-50%)",
        width: "min(calc(100vw - 24px), 420px)",
        zIndex: 100,
        background: "rgba(18, 18, 22, 0.96)",
        color: "#ffffff",
        border: "1px solid rgba(255,255,255,0.16)",
        borderRadius: 18,
        padding: "12px 14px",
        boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
        backdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
      }}
    >
      <FourAppIcon size={38} />
      <button
        type="button"
        onClick={() => {
          markRead(banner.id);
          dismiss();
          if (banner.route === "/today?quick=1") {
            void nav({ to: "/today" });
            window.dispatchEvent(new Event("fc-open-quick"));
          } else {
            void nav({ to: banner.route });
          }
        }}
        style={{
          flex: "1 1 0%",
          minWidth: 0,
          textAlign: "left",
          border: 0,
          background: "transparent",
          color: "#ffffff",
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span style={{ ...F.bebas, color: "#c4a3ff" }}>4Core</span>
          <span style={{ ...F.ocr, color: "#d8d8d8" }}>now</span>
        </div>
        <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.3 }}>{banner.title}</div>
        <div style={{ fontSize: 14, color: "#d8d8d8", lineHeight: 1.4 }}>{banner.body}</div>
      </button>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={dismiss}
        style={{
          width: 44,
          height: 44,
          border: 0,
          borderRadius: 999,
          background: "rgba(255,255,255,0.1)",
          color: "#ffffff",
          fontSize: 14,
          flexShrink: 0,
        }}
      >
        ×
      </button>
    </div>
  );
}

export function NotificationScheduler() {
  const s = useDemo();
  const nav = useNavigate();
  const buildState = useNotifBuildState();
  const [demoQuery, setDemoQuery] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") setDemoQuery(true);
  }, []);

  // Lightweight client scheduler: checks due time-based reminders while app is open
  useEffect(() => {
    const checkDue = () => {
      const now = new Date();
      const hr = now.getHours();
      const nowHHMM = now.toTimeString().slice(0, 5);
      const todayStr = todayKey();
      const day = now.getDay();
      const proteinLeft = Math.max(0, Math.round(buildState.targets.protein - buildState.total.protein));
      const fired = s.firedScheduledDates ?? {};

      for (const rem of s.scheduledReminders) {
        if (!rem.fired && rem.date === todayStr && rem.time <= nowHHMM) {
          s.markReminderFired(rem.id);
          s.pushNotification(
            { type: "coach-briefing", category: "coach", title: rem.title, body: rem.body, route: rem.route },
            { force: true },
          );
        }
      }

      if (hr === 18 && proteinLeft >= 25 && fired["protein-gap"] !== todayStr) {
        const payload = buildNotification("protein-gap", buildState);
        const res = s.pushNotification(payload);
        if (res.delivered) s.markScheduledFired("protein-gap", todayStr);
      } else if (
        s.notif.morningDigest !== false &&
        nowHHMM >= (s.notif.morningDigestTime ?? "08:00") &&
        s.morningDigestSentDate !== todayStr &&
        fired["morning-digest"] !== todayStr
      ) {
        const payload = buildNotification("morning-digest", buildState);
        const res = s.pushNotification(payload);
        if (res.delivered) {
          s.markScheduledFired("morning-digest", todayStr);
          s.markMorningDigestSent(todayStr);
        }
      } else if (hr === 16 && buildState.total.caffeine > 0 && fired["caffeine-cutoff"] !== todayStr) {
        const payload = buildNotification("caffeine-cutoff", buildState);
        const res = s.pushNotification(payload);
        if (res.delivered) s.markScheduledFired("caffeine-cutoff", todayStr);
      } else if (hr === 19 && s.game.streakLastSecuredDate !== todayStr && fired["streak-risk"] !== todayStr) {
        const payload = buildNotification("streak-risk", buildState);
        const res = s.pushNotification(payload);
        if (res.delivered) s.markScheduledFired("streak-risk", todayStr);
      } else if (day === 0 && hr >= 18 && fired["weekly-checkin"] !== todayStr) {
        const payload = buildNotification("weekly-checkin", buildState);
        const res = s.pushNotification(payload);
        if (res.delivered) s.markScheduledFired("weekly-checkin", todayStr);
      }
    };
    const id = window.setInterval(checkDue, 60_000);
    return () => window.clearInterval(id);
  }, [buildState, s]);

  const triggerNow = (type: NotifType) => {
    const payload = buildNotification(type, buildState);
    s.pushNotification(payload, { force: true });
  };

  if (!demoQuery) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setDemoOpen(true)}
        style={{
          position: "fixed",
          right: 16,
          bottom: 92,
          zIndex: 80,
          height: 48,
          padding: "0 14px",
          borderRadius: 999,
          border: "1px solid #b68cff",
          background: "#000000",
          color: "#ffffff",
          fontFamily: "var(--fc-font-body)",
          fontWeight: 700,
          fontSize: 13,
          boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
        }}
      >
        Demo controls
      </button>
      <Sheet open={demoOpen} onClose={() => setDemoOpen(false)} title="Demo controls">
        <div style={{ ...F.sub }}>
          Trigger any push notification instantly to walk through the live flow.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {NOTIF_TYPE_LABELS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                setDemoOpen(false);
                triggerNow(item.type);
              }}
              style={{
                minHeight: 48,
                padding: "0 10px",
                borderRadius: 8,
                border: "1px solid var(--fc-border)",
                background: "var(--fc-surface)",
                color: "var(--fc-text)",
                fontSize: 14,
                fontWeight: 600,
                textAlign: "left",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="fc-btn-secondary"
          onClick={() => {
            s.closeAllCores();
            setDemoOpen(false);
            void nav({ to: "/today" });
          }}
        >
          Close all 4 Cores
        </button>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoAdvanceDay(); setDemoOpen(false); void nav({ to: "/today" }); }}>Advance a day</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoMissDay(); setDemoOpen(false); void nav({ to: "/streak" }); }}>Miss a day</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoJumpSunday(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Sunday 20:00</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoGrantXp(500); setDemoOpen(false); }}>Grant 500 XP</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoReach30DayStreak(); setDemoOpen(false); void nav({ to: "/streak" }); }}>30-day streak</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.resetGameState(); setDemoOpen(false); }}>Reset game</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoReceiveFriendRequest(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Friend request</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoFriendPostsPr(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Friend PR</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoFinishLiveDuel(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Finish duel</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoFriendAcceptsTrainTogether(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Train together</button>
          <button type="button" className="fc-btn-secondary" style={{ fontSize: 14, padding: "0 10px" }} onClick={() => { s.demoCrewHitsStreakDay(); setDemoOpen(false); void nav({ to: "/squad" }); }}>Crew streak</button>
        </div>
        <button
          type="button"
          className="fc-btn"
          onClick={() => {
            s.set({ ...initialData(), appearance: s.appearance, onboarded: true, dob: { d: "14", m: "03", y: "1994" }, profilePersonalised: true });
            setDemoOpen(false);
            void nav({ to: "/today" });
          }}
        >
          Reset demo
        </button>
      </Sheet>
    </>
  );
}