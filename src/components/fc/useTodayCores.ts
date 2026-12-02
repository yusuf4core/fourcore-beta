import { useCoachContext } from "@/lib/fc/coach-context";
import { buildCores, type CoreDatum } from "@/lib/fc/cores";
import { todayKey } from "@/lib/fc/data";
import { getWeekSchedule, programmeById } from "@/lib/fc/programmes";
import { useDemo, useTodayTotals } from "@/lib/fc/store";

/** Today's 4 Cores, built exactly as the Today screen builds them. */
export function useTodayCores(): CoreDatum[] {
  const s = useDemo();
  const ctx = useCoachContext();
  const { plainWaterMl } = useTodayTotals();
  const today = todayKey();
  const canCount = s.log.filter((e) => e.date === today && e.kind === "4core").reduce((t, e) => t + e.qty, 0);
  const schedule = getWeekSchedule(programmeById(s.programmeId), s.workoutLog, s.programmeWeek);
  return buildCores({
    kcal: ctx.consumed.kcal,
    kcalTarget: ctx.target.kcal,
    protein: ctx.consumed.protein,
    proteinTarget: ctx.target.protein,
    waterMl: plainWaterMl,
    waterTargetMl: ctx.target.waterMl,
    canCount,
    trainingDay: Boolean(schedule.todaySession),
    workoutLoggedToday: s.workoutLog.some((w) => w.date === today),
    restDayLogged: s.restDaysLogged.includes(today),
    sessionTime: null,
    sleepHours: s.readiness.sleepHours,
    readinessScore: ctx.readiness.score,
    simpleMode: !s.advancedStats,
  });
}
