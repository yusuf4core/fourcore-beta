import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ConfettiBurst } from "@/components/fc/Feedback";
import { FoodSearchSheet } from "@/components/fc/FoodSearchSheet";
import { GettingStartedCard } from "@/components/fc/GettingStartedCard";
import { FirstRunTip, InfoButton } from "@/components/fc/Help";
import { HexCores } from "@/components/fc/HexCores";
import { CheckIcon } from "@/components/fc/icons";
import { RecoverySheet } from "@/components/fc/RecoverySheet";
import { WaterSheet } from "@/components/fc/WaterSheet";
import { WeeklyRecapStory } from "@/components/fc/WeeklyRecapStory";
import { F, PageHeader, body, card } from "@/components/fc/ui";
import { buildRulesBriefing, useCoachContext } from "@/lib/fc/coach-context";
import { buildCores, summarizeCores, type CoreId } from "@/lib/fc/cores";
import { nowTime, todayKey } from "@/lib/fc/data";
import { sumNutrients } from "@/lib/fc/foods";
import { buildDailyQuests, dateKeyFrom } from "@/lib/fc/game";
import { pageHead } from "@/lib/fc/head";
import { getWeekSchedule, programmeById } from "@/lib/fc/programmes";
import { shouldAutoShowWeeklyRecap } from "@/lib/fc/recap";
import { fmtGrams, fmtInt, sessionDisplayName } from "@/lib/fc/simple";
import { MEALS, useDemo, useTodayTotals } from "@/lib/fc/store";
import { triggerHaptic } from "@/lib/fc/workout-session";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/_app/today")({
  head: pageHead("Today", "Your real 4 Cores, next action and daily coaching at a glance."),
  component: Today,
});

function toMins(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minsToTime(total: number): string {
  const clamped = ((total % 1440) + 1440) % 1440;
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

type TimelineItem = {
  id: string;
  time: string;
  mins: number;
  title: string;
  detail: string;
  past: boolean;
  done?: boolean;
  isNext?: boolean;
  cta?: { label: string; onClick: () => void };
};

function Today() {
  const s = useDemo();
  const nav = useNavigate();
  const ctx = useCoachContext();
  const { plainWaterMl } = useTodayTotals();
  const [foodOpen, setFoodOpen] = useState(false);
  const [waterOpen, setWaterOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [confettiEvent, setConfettiEvent] = useState<{ key: number; size: "small" | "big" } | null>(null);

  useEffect(() => {
    if (shouldAutoShowWeeklyRecap(s.weeklyRecapSeenWeek)) {
      setRecapOpen(true);
    }
  }, [s.weeklyRecapSeenWeek]);

  const simple = !s.advancedStats;
  const today = todayKey();
  const gameDate = dateKeyFrom(Date.now(), s.game.dayOffset);
  const todayLog = s.log.filter((entry) => entry.date === today);
  const canCount = todayLog.filter((entry) => entry.kind === "4core").reduce((total, entry) => total + entry.qty, 0);
  const prog = programmeById(s.programmeId);
  const schedule = getWeekSchedule(prog, s.workoutLog, s.programmeWeek);
  const sessionDay = schedule.todaySession ?? schedule.nextSession;
  const hasPlannedToday = Boolean(schedule.todaySession);
  const sessionTitle = sessionDisplayName(sessionDay.id, sessionDay.title, simple);
  const sessionTime = s.sessionTimes[sessionDay.id] ?? s.usualTrainingTime;

  const cores = buildCores({
    kcal: ctx.consumed.kcal,
    kcalTarget: ctx.target.kcal,
    protein: ctx.consumed.protein,
    proteinTarget: ctx.target.protein,
    waterMl: plainWaterMl,
    waterTargetMl: ctx.target.waterMl,
    canCount,
    trainingDay: hasPlannedToday,
    workoutLoggedToday: ctx.sessions.loggedToday,
    restDayLogged: s.restDaysLogged.includes(today),
    sessionTime: hasPlannedToday ? sessionTime : null,
    sleepHours: s.readiness.sleepHours,
    readinessScore: ctx.readiness.score,
    simpleMode: simple,
  });
  const { closedCount, allClosed } = summarizeCores(cores);
  const prevClosedRef = useRef<Record<string, boolean> | null>(null);
  useEffect(() => {
    const nextMap: Record<string, boolean> = {};
    for (const c of cores) nextMap[c.id] = c.closed;
    if (prevClosedRef.current) {
      const newlyClosed = cores.filter((c) => c.closed && !prevClosedRef.current?.[c.id]);
      if (newlyClosed.length > 0) {
        triggerHaptic(allClosed ? [25, 40, 25, 40] : 20);
        setConfettiEvent({ key: Date.now(), size: allClosed ? "big" : "small" });
        if (!allClosed) {
          toast.success(`${newlyClosed[0]!.name} core closed.`);
        }
      }
    }
    prevClosedRef.current = nextMap;
  }, [cores, allClosed]);

  const dailyQuests = buildDailyQuests({
    hasBreakfast: todayLog.some((e) => e.kind === "food" && e.meal === "breakfast"),
    hasLunch: todayLog.some((e) => e.kind === "food" && e.meal === "lunch"),
    protein: ctx.consumed.protein,
    proteinTarget: ctx.target.protein,
    waterMl: plainWaterMl + canCount * 330,
    waterTargetMl: ctx.target.waterMl,
    isTrainingDay: hasPlannedToday,
    workoutLoggedToday: ctx.sessions.loggedToday,
    restDayLogged: s.restDaysLogged.includes(today),
    nextSessionTitle: sessionTitle,
  });
  const questsDone = dailyQuests.filter((q) => q.done).length;
  const showQuests = s.game.activeDays >= 1 || questsDone > 0;

  useEffect(() => {
    if (!allClosed) return;
    if (s.perfectDayXpDate !== today) s.securePerfectDay();
  }, [allClosed, today, s.perfectDayXpDate]);

  useEffect(() => {
    for (const q of dailyQuests) {
      if (q.done) s.claimDailyQuestXp(q.id, q.title);
    }
    if (questsDone === 3 && s.game.allDailyQuestsBonusDate !== gameDate) {
      s.set({ game: { ...s.game, allDailyQuestsBonusDate: gameDate } });
      toast.success("All 3 daily quests done.");
    }
  }, [questsDone, gameDate]);

  const openCore = (id: CoreId) => {
    if (id === "energy") void nav({ to: "/intake" });
    if (id === "performance") void nav({ to: "/train" });
    if (id === "hydration") setWaterOpen(true);
    if (id === "recovery") setRecoveryOpen(true);
  };

  const currentTime = nowTime();
  const nowMins = toMins(currentTime);

  const timeline = useMemo(() => {
    const items: TimelineItem[] = [];

    for (const slot of MEALS) {
      const entries = todayLog.filter((e) => e.meal === slot.id);
      if (entries.length === 0) continue;
      const sum = sumNutrients(entries.map((e) => e.nutrients));
      const firstTime = entries.map((e) => e.time).sort()[0] ?? "08:00";
      items.push({
        id: `meal-${slot.id}`,
        time: firstTime,
        mins: toMins(firstTime),
        title: slot.label,
        detail: `${fmtInt(sum.kcal)} kcal · ${fmtGrams(sum.protein)} protein`,
        past: true,
        done: true,
      });
    }

    const sessionMins = toMins(sessionTime);
    const fuelUpMins = Math.max(420, sessionMins - 90);
    const fuelUpTime = minsToTime(fuelUpMins);

    if (hasPlannedToday && !ctx.sessions.loggedToday) {
      items.push({
        id: "fuel-up",
        time: fuelUpTime,
        mins: fuelUpMins,
        title: "Fuel up",
        detail: `${fmtGrams(ctx.remaining.protein)} protein left today`,
        past: fuelUpMins < nowMins,
        cta: {
          label: "Ask coach",
          onClick: () => void nav({ to: "/coach", search: { q: `What should I eat at ${fuelUpTime} before ${sessionTitle} at ${sessionTime}?` } }),
        },
      });
    }

    if (hasPlannedToday) {
      items.push({
        id: "session",
        time: sessionTime,
        mins: sessionMins,
        title: `${sessionTitle} session`,
        detail: ctx.sessions.loggedToday ? "Session done" : `${sessionDay.estMinutes} min`,
        past: ctx.sessions.loggedToday,
        done: ctx.sessions.loggedToday,
        isNext: !ctx.sessions.loggedToday,
        ...(ctx.sessions.loggedToday
          ? {}
          : {
              cta: {
                label: "Start",
                onClick: () => void nav({ to: "/workout/$dayId", params: { dayId: sessionDay.id } }),
              },
            }),
      });
    } else {
      const restDone = s.restDaysLogged.includes(today);
      items.push({
        id: "rest-day",
        time: "18:00",
        mins: 18 * 60,
        title: "Rest day",
        detail: restDone ? "Rest day logged" : "Planned recovery day",
        past: restDone,
        done: restDone,
        isNext: !restDone,
        ...(restDone
          ? {}
          : {
              cta: {
                label: "Log rest",
                onClick: () => {
                  s.logRestDay();
                  toast.success("Rest day logged");
                },
              },
            }),
      });
    }

    items.push({
      id: "wind-down",
      time: "22:30",
      mins: 22 * 60 + 30,
      title: "Wind down",
      detail: "Aim for 8 hours sleep",
      past: nowMins >= 22 * 60 + 30,
    });

    items.sort((a, b) => a.mins - b.mins);
    if (!items.some((i) => i.isNext)) {
      const upcoming = items.find((i) => !i.past && !i.done);
      if (upcoming) upcoming.isNext = true;
    }
    return items;
  }, [todayLog, sessionTime, hasPlannedToday, ctx.sessions.loggedToday, ctx.remaining.protein, sessionTitle, sessionDay.id, sessionDay.estMinutes, nowMins, s.restDaysLogged, today]);

  const nowInsertIndex = useMemo(() => {
    const idx = timeline.findIndex((item) => !item.done && item.mins >= nowMins);
    return idx === -1 ? timeline.length : idx;
  }, [timeline, nowMins]);

  const coachTip = useMemo(() => {
    const rules = buildRulesBriefing(ctx);
    return rules[0] ?? "Keep protein steady across lunch and dinner today.";
  }, [ctx]);

  let rotatingCard: { eyebrow: string; title: string; body: string; cta: string; onClick: () => void };
  if (!s.profilePersonalised) {
    rotatingCard = {
      eyebrow: "Setup",
      title: "Personalise your targets",
      body: "Add your height, weight and training days. Takes a minute.",
      cta: "Set targets",
      onClick: () => void nav({ to: "/profile", search: { view: "goals" } }),
    };
  } else if (coachTip) {
    rotatingCard = {
      eyebrow: "Coach tip",
      title: coachTip,
      body: "Guidance, not medical advice.",
      cta: "Ask coach",
      onClick: () => void nav({ to: "/coach", search: { q: coachTip } }),
    };
  } else {
    rotatingCard = {
      eyebrow: "Coach",
      title: "Plan the rest of your day",
      body: "Ask about meals, water or your next session.",
      cta: "Ask coach",
      onClick: () => void nav({ to: "/coach" }),
    };
  }

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Today" showBell />
      <ConfettiBurst triggerKey={confettiEvent?.key ?? null} size={confettiEvent?.size ?? "small"} />
      <div style={{ ...body, paddingBottom: 24 }}>
        <div className="fc-today-grid">
          <section className="fc-today-cores" style={{ ...card, gap: 12 }} aria-labelledby="cores-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <h2 id="cores-title" style={{ ...F.title, fontSize: 18, margin: 0 }}>4 Cores</h2>
                <InfoButton termId="four-cores" />
              </div>
              <span style={{ ...F.data, fontSize: 13, fontWeight: 600, color: "var(--fc-text-muted)" }}>{closedCount} of 4 closed</span>
            </div>
            <HexCores cores={cores} onSelect={openCore} />
            <FirstRunTip id="tip-today" text="Tap any hexagon to log or see your progress." />
          </section>

          <GettingStartedCard />

          {s.activeWorkout && s.activeWorkout.date === today && (
            <section className="fc-today-greeting" style={{ ...card, background: "var(--fc-accent-soft)", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div style={{ minWidth: 0, flex: "1 1 180px" }}>
                <div style={{ ...F.label, color: "var(--fc-accent-text)" }}>Workout in progress</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginTop: 2 }}>{s.activeWorkout.dayTitle}</div>
              </div>
              <button
                type="button"
                className="fc-btn"
                style={{ height: 48, padding: "0 18px" }}
                onClick={() => void nav({ to: "/workout/$dayId", params: { dayId: s.activeWorkout!.dayId } })}
              >
                Resume
              </button>
            </section>
          )}

          {s.game.lastFreezeNotice && (
            <section className="fc-today-greeting" style={{ ...card, background: "var(--fc-accent-soft)", flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Streak frozen. 1 freeze used, {s.game.lastFreezeNotice.remaining} left.</div>
                <div style={F.sub}>Your streak stayed intact.</div>
              </div>
              <Link to="/streak" className="fc-btn-secondary" style={{ height: 48, padding: "0 16px" }}>Streak</Link>
            </section>
          )}

          <section className="fc-today-timeline" style={{ ...card, gap: 12 }} aria-labelledby="timeline-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <h2 id="timeline-title" style={{ ...F.title, fontSize: 18, margin: 0 }}>Today</h2>
              {showQuests && (
                <span style={{ ...F.data, fontWeight: 600, color: "var(--fc-text-muted)", minHeight: 44, display: "inline-flex", alignItems: "center" }}>{questsDone} of 3 daily quests</span>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {timeline.map((item, idx) => {
                const showNowBefore = idx === nowInsertIndex;
                const isHighlighted = Boolean(item.isNext);
                return (
                  <div key={item.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {showNowBefore && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 0" }} aria-label={`Current time ${currentTime}`}>
                        <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--fc-accent-text)", flexShrink: 0 }} />
                        <span style={{ ...F.data, fontWeight: 700, color: "var(--fc-accent-text)" }}>Now · {currentTime}</span>
                        <span style={{ flex: 1, height: 1, background: "var(--fc-accent-soft)" }} />
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: isHighlighted ? "14px 14px" : "8px 10px",
                        borderRadius: 14,
                        background: isHighlighted ? "var(--fc-accent-soft)" : "transparent",
                        opacity: item.past && !isHighlighted ? 0.68 : 1,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                        <span style={{ ...F.data, width: 42, flexShrink: 0, color: isHighlighted ? "var(--fc-accent-text)" : "var(--fc-text-muted)", fontWeight: isHighlighted ? 700 : 500 }}>
                          {item.time}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            {isHighlighted && <span style={{ ...F.data, fontWeight: 700, color: "var(--fc-accent-text)" }}>Next up ·</span>}
                            <span style={{ fontWeight: isHighlighted ? 700 : 600, fontSize: isHighlighted ? 17 : 15, color: "var(--fc-text)" }}>{item.title}</span>
                            {item.done && <CheckIcon size={15} color="var(--fc-accent-text)" />}
                          </div>
                          <div style={{ ...F.sub, fontSize: 13 }}>{item.detail}</div>
                        </div>
                      </div>
                      {item.cta && (
                        <button
                          type="button"
                          className={isHighlighted ? "fc-btn" : "fc-btn-secondary"}
                          style={{ height: 44, minHeight: 44, padding: "0 16px", fontSize: 14, flexShrink: 0 }}
                          onClick={item.cta.onClick}
                        >
                          {item.cta.label}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {nowInsertIndex === timeline.length && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 0" }} aria-label={`Current time ${currentTime}`}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: "var(--fc-accent-text)", flexShrink: 0 }} />
                  <span style={{ ...F.data, fontWeight: 700, color: "var(--fc-accent-text)" }}>Now · {currentTime}</span>
                  <span style={{ flex: 1, height: 1, background: "var(--fc-accent-soft)" }} />
                </div>
              )}
            </div>
          </section>

          <section className="fc-today-rotating" style={{ ...card, gap: 10 }} aria-labelledby="rotating-title">
            <span style={{ ...F.label, color: "var(--fc-accent-text)" }}>{rotatingCard.eyebrow}</span>
            <h2 id="rotating-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>{rotatingCard.title}</h2>
            <p style={{ ...F.sub, margin: 0 }}>{rotatingCard.body}</p>
            <div>
              <button type="button" className="fc-btn-secondary" style={{ height: 48 }} onClick={rotatingCard.onClick}>
                {rotatingCard.cta}
              </button>
            </div>
          </section>
        </div>
      </div>
      <FoodSearchSheet open={foodOpen} onClose={() => setFoodOpen(false)} initialMeal="dinner" />
      <WaterSheet open={waterOpen} onClose={() => setWaterOpen(false)} />
      <RecoverySheet open={recoveryOpen} onClose={() => setRecoveryOpen(false)} />
      <WeeklyRecapStory open={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
  );
}
