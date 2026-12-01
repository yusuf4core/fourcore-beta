import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { FourMark } from "./Brand";
import { HexRing } from "./HexCores";
import { CloseIcon, StreakIcon } from "./icons";
import { F } from "./ui";
import { computeWeeklyRecap, recapDisplayName, renderRecapCardDataUrl, type RecapCardData } from "@/lib/fc/recap";
import { fmtInt } from "@/lib/fc/simple";
import { useDemo, useTodayTotals, userAge } from "@/lib/fc/store";

export function WeeklyRecapStory({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const s = useDemo();
  const { targets } = useTodayTotals();
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const age = userAge(s.dob);
  const displayName = recapDisplayName(s.name, age);
  const simple = !s.advancedStats;

  const stats = useMemo(
    () =>
      computeWeeklyRecap({
        weekHistory: s.weekHistory,
        workoutLog: s.workoutLog,
        kcalTarget: targets.kcal,
        proteinTarget: targets.protein,
        trainingDaysGoal: s.profile.trainingDays,
        game: s.game,
        points: s.points,
        scansThisWeek: s.scans,
        simpleMode: simple,
      }),
    [s.weekHistory, s.workoutLog, targets.kcal, targets.protein, s.profile.trainingDays, s.game, s.points, s.scans, simple],
  );

  const cards: RecapCardData[] = useMemo(
    () => [
      {
        eyebrow: "Weekly recap · 4 Cores",
        headline: "Your week in 4 Cores.",
        bigValue: `${stats.coresClosedTotal} / ${stats.coresPossible}`,
        subline: "Cores closed across Energy, Performance, Hydration and Recovery.",
        footer: "4Core · Weekly recap",
      },
      {
        eyebrow: "Training",
        headline: "Sessions done.",
        bigValue: `${stats.sessionsDone} of ${stats.sessionsGoal}`,
        subline: `${stats.totalMinutes} min logged · ${fmtInt(stats.totalVolumeKg)} kg moved this week.`,
        footer: "4Core · Consistency pays",
      },
      {
        eyebrow: stats.bestLift?.isPr ? "New personal best" : "Best lift",
        headline: stats.bestLift ? stats.bestLift.name : "Ready for your first lift.",
        bigValue: stats.bestLift ? `${stats.bestLift.weightKg} kg × ${stats.bestLift.reps}` : "0 kg",
        subline: stats.bestLift
          ? `Best lift estimate ${stats.bestLift.est1rmKg} kg.`
          : "Log a session this week to set your benchmark.",
        footer: "4Core · Strength progress",
      },
      {
        eyebrow: "Daily streak",
        headline: "Keeping the chain alive.",
        bigValue: `${stats.streakDays} days`,
        subline: `Best streak: ${stats.bestStreak} days. One log a day keeps it going.`,
        footer: "4Core · Daily streak",
      },
      {
        eyebrow: "XP, points and next step",
        headline: `+${fmtInt(stats.xpEarned)} XP earned.`,
        bigValue: `${fmtInt(stats.pointsBalance)} pts`,
        subline: stats.coachTip,
        footer: "4Core · Coach tip for next week",
      },
    ],
    [stats],
  );

  if (!open || typeof document === "undefined") return null;

  const current = cards[index] ?? cards[0]!;
  const goNext = () => {
    if (index < cards.length - 1) setIndex((i) => i + 1);
    else {
      s.markWeeklyRecapSeen(stats.weekKey);
      setIndex(0);
      onClose();
    }
  };
  const goPrev = () => {
    if (index > 0) setIndex((i) => i - 1);
  };
  const closeAll = () => {
    s.markWeeklyRecapSeen(stats.weekKey);
    setIndex(0);
    onClose();
  };

  const shareCard = async () => {
    const dataUrl = renderRecapCardDataUrl(current, { displayName, weekLabel: stats.weekLabel });
    if (!dataUrl) {
      toast.error("Could not generate share image");
      return;
    }
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `4core-recap-${index + 1}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: "4Core Weekly Recap", files: [file] });
        return;
      }
    } catch {
      // Fall back to direct image download.
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `4core-recap-${index + 1}.png`;
    a.click();
    toast.success("Recap card saved (1080 × 1920)");
  };

  return createPortal(
    <div
      className="fourcore-design"
      role="dialog"
      aria-modal="true"
      aria-label="Weekly recap story"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 95,
        background: "#0a0a0a",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        padding: "max(16px, env(safe-area-inset-top)) 16px max(24px, env(safe-area-inset-bottom))",
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (dx < -45) goNext();
        else if (dx > 45) goPrev();
      }}
    >
      <div style={{ maxWidth: 520, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", flex: 1, gap: 16 }}>
        {/* 5-segment progress bar */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
          {cards.map((c, idx) => (
            <button
              key={c.eyebrow}
              type="button"
              aria-label={`Card ${idx + 1} of ${cards.length}`}
              onClick={() => setIndex(idx)}
              style={{
                padding: "10px 0",
                border: 0,
                background: "transparent",
                display: "flex",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  width: "100%",
                  height: 4,
                  borderRadius: 999,
                  background: idx <= index ? "#9b5cff" : "rgba(255,255,255,0.22)",
                  display: "block",
                }}
              />
            </button>
          ))}
        </div>

        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <FourMark size={24} color="#ffffff" />
            <span style={{ fontSize: 14, color: "#c4c4c4", fontWeight: 600 }}>
              {displayName ? `${displayName} · ${stats.weekLabel}` : stats.weekLabel}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close weekly recap"
            onClick={closeAll}
            style={{ width: 44, height: 44, minHeight: 44, border: 0, borderRadius: 999, background: "rgba(255,255,255,0.1)", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <CloseIcon size={20} color="#ffffff" />
          </button>
        </div>

        {/* Card body */}
        <div
          style={{
            flex: 1,
            borderRadius: 20,
            background: "radial-gradient(circle at 50% 25%, rgba(88,2,174,0.34), #141414 70%)",
            padding: 24,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 20,
          }}
        >
          <span style={{ ...F.label, color: "#c9a6ff" }}>{current.eyebrow}</span>
          <h2 style={{ ...F.title, fontSize: "clamp(30px, 8vw, 44px)", margin: 0 }}>{current.headline}</h2>

          {index === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
              {stats.coreBreakdown.map((c) => (
                <div key={c.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <HexRing core={c.id} percent={c.pct} size={58} strokeWidth={5} closed={c.closedDays >= 6} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</span>
                  <span style={{ fontSize: 13, color: "#c4c4c4", fontVariantNumeric: "tabular-nums" }}>{c.closedDays}/7</span>
                </div>
              ))}
            </div>
          )}

          {index === 3 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ ...F.hero, fontSize: "clamp(58px, 16vw, 84px)" }}>{stats.streakDays}</span>
              <StreakIcon size={44} />
            </div>
          ) : (
            <div style={{ ...F.hero, fontSize: "clamp(48px, 13vw, 72px)" }}>{current.bigValue}</div>
          )}

          <p style={{ ...F.body, color: "#e5e5e5", margin: 0 }}>{current.subline}</p>
        </div>

        {/* Controls */}
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="fc-btn-secondary" style={{ background: "#1f1f1f", color: "#ffffff", borderColor: "rgba(255,255,255,0.2)", padding: "0 16px" }} onClick={goPrev} disabled={index === 0}>
            Back
          </button>
          <button type="button" className="fc-btn-light" style={{ flex: 1 }} onClick={() => void shareCard()}>
            Share
          </button>
          <button type="button" className="fc-btn" style={{ flex: 1 }} onClick={goNext}>
            {index === cards.length - 1 ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}