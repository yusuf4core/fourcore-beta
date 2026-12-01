import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { InfoButton } from "@/components/fc/Help";
import { StreakIcon } from "@/components/fc/icons";
import { WeeklyRecapStory } from "@/components/fc/WeeklyRecapStory";
import { Chip, F, PageHeader, body, card } from "@/components/fc/ui";
import { formatStreakLabel } from "@/lib/fc/onboarding";
import {
  FREEZE_COST_POINTS,
  MAX_FREEZES,
  REPAIR_COST_POINTS,
  STREAK_MILESTONES,
  dateKeyFrom,
  effectiveStreakDate,
  nextStreakMilestone,
  type StreakDayStatus,
} from "@/lib/fc/game";
import { pageHead } from "@/lib/fc/head";
import { useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/_app/streak")({
  head: pageHead("Streak", "Your daily streak, month calendar, freezes and milestone rewards."),
  component: StreakScreen,
});

function buildMonthGrid(dayOffset: number) {
  const ref = new Date(Date.now() + dayOffset * 86_400_000);
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const monthLabel = ref.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ key: string; day: number } | null> = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ key, day: d });
  }
  return { monthLabel, cells };
}

function dayCellColors(status: StreakDayStatus | undefined, isToday: boolean) {
  if (status === "perfect") return { bg: "#5802ae", fg: "#ffffff", border: "#9b5cff", label: "Perfect day" };
  if (status === "secured") return { bg: "var(--fc-accent-soft)", fg: "var(--fc-accent-text)", border: "var(--fc-accent-text)", label: "Secured" };
  if (status === "frozen") return { bg: "var(--fc-surface-2)", fg: "var(--fc-text)", border: "var(--fc-border-strong)", label: "Frozen" };
  if (status === "missed") return { bg: "var(--fc-danger-bg)", fg: "var(--fc-danger)", border: "var(--fc-danger)", label: "Missed" };
  return {
    bg: "transparent",
    fg: isToday ? "var(--fc-text)" : "var(--fc-text-muted)",
    border: isToday ? "var(--fc-text)" : "var(--fc-border)",
    label: "Not logged",
  };
}

function StreakScreen() {
  const s = useDemo();
  const [recapOpen, setRecapOpen] = useState(false);
  const game = s.game;
  const today = effectiveStreakDate(Date.now(), game.dayOffset);
  const todayCalendarKey = dateKeyFrom(Date.now(), game.dayOffset);
  const secured = game.streakLastSecuredDate === today;
  const next = nextStreakMilestone(game.streakDays, game.milestoneDays);
  const { monthLabel, cells } = buildMonthGrid(game.dayOffset);

  const onBuyFreeze = () => {
    const res = s.buyStreakFreeze();
    if (res.ok) toast.success("Streak freeze added");
    else toast.error(res.reason ?? "Could not add freeze");
  };

  const onRepair = () => {
    const res = s.repairMissedStreak();
    if (res.ok) toast.success("Streak repaired");
    else toast.error(res.reason ?? "Could not repair streak");
  };

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Streak" backTo="/today" backLabel="Today" />
      <div style={{ ...body, paddingBottom: 28 }}>
        <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <section style={{ ...card, background: "#000000", color: "#ffffff", position: "relative", overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", position: "relative" }}>
              <span style={{ ...F.label, color: "#e5d4ff", display: "inline-flex", alignItems: "center", gap: 6 }}>
                {formatStreakLabel(game.streakDays)}
                <InfoButton termId="streak" dark />
              </span>
              <Chip color={secured ? "#5802ae" : "#d8d8d8"} dark>{secured ? "Today secured" : "One log secures today"}</Chip>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", position: "relative" }} aria-label={formatStreakLabel(game.streakDays)}>
              <span style={{ ...F.hero, fontSize: "clamp(64px, 16vw, 80px)", lineHeight: 0.9 }}>{game.streakDays}</span>
              <StreakIcon size={40} />
            </div>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap", ...F.subDark, position: "relative" }}>
              <span>Best: <strong style={{ color: "#ffffff" }}>{game.bestStreak} days</strong></span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>Freezes held: <strong style={{ color: "#ffffff" }}>{game.freezes} of {MAX_FREEZES}</strong><InfoButton termId="streak-freeze" dark /></span>
              <span>Grace window: <strong style={{ color: "#ffffff" }}>until 03:00</strong></span>
            </div>
            <p style={{ ...F.subDark, margin: 0, position: "relative" }}>
              Log food, finish a workout, log a planned rest day or hit your water target. Perfect days count double towards milestones.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative" }}>
              <button type="button" className="fc-btn-light" style={{ height: 48 }} onClick={() => setRecapOpen(true)}>
                Weekly recap
              </button>
            </div>
          </section>

          {game.lastFreezeNotice && (
            <section style={{ ...card, background: "var(--fc-accent-soft)", borderColor: "var(--fc-accent-text)" }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Streak frozen. 1 freeze used, {game.lastFreezeNotice.remaining} left.</div>
              <div style={F.sub}>Your streak stayed intact for {game.lastFreezeNotice.date}.</div>
              <button type="button" className="fc-btn-secondary" style={{ alignSelf: "flex-start" }} onClick={() => s.dismissFreezeNotice()}>Dismiss</button>
            </section>
          )}

          {game.repairOffer && (
            <section style={{ ...card, background: "var(--fc-warn-bg)", borderColor: "var(--fc-warn)" }}>
              <div style={{ ...F.label, color: "var(--fc-warn)" }}>Missed day</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>Restore your {game.repairOffer.previousStreak}-day streak</div>
              <p style={{ ...F.sub, margin: 0, color: "var(--fc-text)" }}>
                Available within 48 hours for {REPAIR_COST_POINTS} points, once a month. You have {s.points} points.
              </p>
              <button type="button" className="fc-btn" style={{ alignSelf: "flex-start" }} onClick={onRepair}>
                Repair for {REPAIR_COST_POINTS} pts
              </button>
            </section>
          )}

          <section style={card} aria-labelledby="cal-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 id="cal-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>{monthLabel}</h2>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", ...F.sub, fontSize: 13 }}>
                <span>Purple = perfect</span>
                <span>Tinted = secured</span>
                <span>Grey = frozen</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6, textAlign: "center" }}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div key={`${d}-${i}`} style={{ ...F.data, color: "var(--fc-text-muted)", fontWeight: 600, paddingBottom: 4 }}>{d}</div>
              ))}
              {cells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const status = game.streakCalendar[cell.key];
                const isToday = cell.key === todayCalendarKey;
                const c = dayCellColors(status, isToday);
                return (
                  <div
                    key={cell.key}
                    aria-label={`${cell.key}: ${c.label}`}
                    style={{
                      minHeight: 40,
                      borderRadius: 10,
                      border: `1px solid ${c.border}`,
                      background: c.bg,
                      color: c.fg,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      ...F.data,
                      fontWeight: isToday || status ? 700 : 500,
                    }}
                  >
                    {cell.day}
                  </div>
                );
              })}
            </div>
          </section>

          <section style={card} aria-labelledby="freeze-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 id="freeze-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>Streak freezes</h2>
              <span style={{ ...F.data, fontWeight: 700 }}>{game.freezes} / {MAX_FREEZES} held</span>
            </div>
            <p style={{ ...F.sub, margin: 0 }}>
              Earn 1 freeze every 7 streak days, or buy 1 for {FREEZE_COST_POINTS} points. Freezes cover a missed day automatically.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button type="button" className="fc-btn-secondary" disabled={game.freezes >= MAX_FREEZES} onClick={onBuyFreeze}>
                {game.freezes >= MAX_FREEZES ? "Max freezes held" : `Buy 1 freeze (${FREEZE_COST_POINTS} pts)`}
              </button>
              <span style={F.sub}>Points balance: {s.points} pts</span>
            </div>
          </section>

          <section style={card} aria-labelledby="mile-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 id="mile-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>Milestones</h2>
              <span style={{ ...F.sub }}>{next.remaining > 0 ? `${next.remaining} days to ${next.title}` : "Top milestone reached"}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {STREAK_MILESTONES.map((m) => {
                const unlocked = game.unlockedMilestones.includes(m.days);
                const rewardText = [
                  m.badgeId ? "Badge" : "",
                  m.xp > 0 ? `${m.xp} XP` : "",
                  m.freezes > 0 ? `${m.freezes} freeze` : "",
                  m.walletTitle ?? "",
                ].filter(Boolean).join(" · ");
                return (
                  <div key={m.days} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid var(--fc-border)" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{m.days} days · {m.title}</div>
                      <div style={{ ...F.sub, marginTop: 2 }}>{rewardText}</div>
                    </div>
                    <Chip color={unlocked ? "#5802ae" : "#4a4a4a"}>{unlocked ? "Unlocked" : `${m.days}d`}</Chip>
                  </div>
                );
              })}
            </div>
            <Link to="/rewards" className="fc-btn-secondary" style={{ alignSelf: "flex-start" }}>View Rewards wallet</Link>
          </section>
        </div>
      </div>
      <WeeklyRecapStory open={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
  );
}