import { Link } from "@tanstack/react-router";
import { InfoButton } from "./Help";
import { HeartRateIcon, HrvIcon, ReadinessIcon, SleepIcon } from "./icons";
import { F, Sheet } from "./ui";
import { SLEEP_GOAL_HOURS, formatSleep } from "@/lib/fc/cores";
import { computeReadiness } from "@/lib/fc/programmes";
import { recoveryStatus } from "@/lib/fc/simple";
import { useDemo } from "@/lib/fc/store";

export function RecoverySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDemo();
  const readiness = computeReadiness(s.readiness);
  const simple = !s.advancedStats;
  const recWord = recoveryStatus(readiness.score);
  const rows = simple ? [
    { label: "Sleep", value: `${formatSleep(s.readiness.sleepHours)} of ${SLEEP_GOAL_HOURS}h`, icon: <SleepIcon size={18} color="var(--fc-core-recovery)" />, termId: "core-recovery" },
    { label: "Recovery", value: recWord.charAt(0).toUpperCase() + recWord.slice(1), icon: <ReadinessIcon size={18} color="var(--fc-core-recovery)" />, termId: "core-recovery" },
  ] : [
    { label: "Sleep", value: `${formatSleep(s.readiness.sleepHours)} of ${SLEEP_GOAL_HOURS}h`, icon: <SleepIcon size={18} color="var(--fc-core-recovery)" />, termId: "core-recovery" },
    { label: "Resting HR", value: `${s.readiness.restingHr} bpm`, icon: <HeartRateIcon size={18} color="var(--fc-core-recovery)" />, termId: "resting-hr" },
    { label: "HRV", value: `${s.readiness.hrvMs} ms`, icon: <HrvIcon size={18} color="var(--fc-core-recovery)" />, termId: "hrv" },
    { label: "Readiness", value: `${readiness.score} of 100 · ${readiness.label}`, icon: <ReadinessIcon size={18} color="var(--fc-core-recovery)" />, termId: "readiness" },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Recovery core">
      <p style={{ ...F.body, margin: 0 }}>{simple ? `Aim for ${SLEEP_GOAL_HOURS}h sleep and good recovery to close this core.` : `Sleep and readiness close this core. Aim for ${SLEEP_GOAL_HOURS}h sleep and readiness of 60 or more.`}</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {rows.map((row) => (
          <div key={row.label} style={{ background: "var(--fc-surface-2)", borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
              <span style={{ ...F.sub, display: "inline-flex", alignItems: "center", gap: 6 }}>{row.icon}{row.label}</span>
              <InfoButton termId={row.termId} />
            </div>
            <div style={{ ...F.data, fontSize: 16, fontWeight: 700, marginTop: 6 }}>{row.value}</div>
          </div>
        ))}
      </div>
      <Link to="/coach" search={{ q: `My sleep was ${formatSleep(s.readiness.sleepHours)} and readiness is ${readiness.score}. What should I do for recovery today?` }} className="fc-btn" onClick={onClose}>Ask about recovery</Link>
    </Sheet>
  );
}
