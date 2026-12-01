import { useState } from "react";
import { toast } from "sonner";
import { HexRing } from "./HexCores";
import { InfoIcon, StreakIcon } from "./icons";
import { F, StreakBadge } from "./ui";
import { formatLitres } from "@/lib/fc/cores";
import {
  ageBandDefaults,
  buildOnboardingWeekPlan,
  firstLogDrinksRemaining,
  formatStreakLabel,
  onboardingGoalPhrase,
  type InviteProfile,
  type PendingOnboarding,
} from "@/lib/fc/onboarding";

const h1Style = {
  fontFamily: "var(--fc-font-display)",
  fontWeight: 700,
  fontStyle: "normal" as const,
  textTransform: "none" as const,
  fontSize: "clamp(30px, 8vw, 40px)",
  lineHeight: 1.1,
  margin: 0,
};

const surfaceCard = {
  background: "var(--fc-surface)",
  borderRadius: 16,
  padding: 16,
  display: "flex",
  flexDirection: "column" as const,
  gap: 10,
};

export function PlanPreviewStep({
  pending,
  onConfirm,
  onChangeGoal,
}: {
  pending: PendingOnboarding;
  onConfirm: () => void;
  onChangeGoal: () => void;
}) {
  const goal = pending.goal ?? "build";
  const rows = buildOnboardingWeekPlan(goal, pending.trainingDays, pending.timeSlot);
  const coreLabels = [
    { id: "energy" as const, label: "Energy" },
    { id: "performance" as const, label: "Performance" },
    { id: "hydration" as const, label: "Hydration" },
    { id: "recovery" as const, label: "Recovery" },
  ];
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h1 style={h1Style}>Your week</h1>
          <p style={{ ...F.sub, margin: 0 }}>
            Built for {onboardingGoalPhrase(goal)}, {pending.trainingDays} days a week.
          </p>
        </div>
        <div style={surfaceCard}>
          {rows.map((row) => (
            <div key={row.dayLabel} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "6px 0" }}>
              <span style={{ ...F.data, width: 38, fontWeight: 700, color: "var(--fc-accent-text)" }}>{row.dayLabel}</span>
              <span style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>{row.title}</span>
              <span style={{ ...F.data, color: "var(--fc-text-muted)", fontWeight: 600 }}>{row.time}</span>
            </div>
          ))}
        </div>
        <div style={surfaceCard}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Today's 4 Cores</div>
          <div className="fc-cores-row">
            {coreLabels.map((c) => (
              <div key={c.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <HexRing core={c.id} percent={0} size={56} strokeWidth={5.5} closed={false} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fc-text-muted)" }}>{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={onConfirm}>Looks good</button>
        <button type="button" onClick={onChangeGoal} style={{ background: "transparent", border: 0, color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}>
          Change
        </button>
      </div>
    </>
  );
}

export function FirstLogStep({
  pending,
  waterMl,
  waterTargetMl,
  onLogWater,
  onContinue,
  onScanCan,
}: {
  pending: PendingOnboarding;
  waterMl: number;
  waterTargetMl: number;
  onLogWater: () => void;
  onContinue: () => void;
  onScanCan: () => void;
}) {
  const logged = pending.firstDrinkLogged;
  const pct = Math.min(100, Math.round((waterMl / Math.max(1, waterTargetMl)) * 100));
  const drinksLeft = firstLogDrinksRemaining(waterMl, waterTargetMl, 250);

  const shareProgress = async () => {
    const text = "Started my Hydration core and 1-day streak on 4Core.";
    try {
      if (navigator.share) await navigator.share({ title: "4Core", text });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        toast.success("Copied to share");
      }
    } catch {
      // User dismissed share sheet.
    }
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 20, paddingTop: 12 }}>
        <h1 style={h1Style}>{logged ? "Hydration started" : "Start your first core"}</h1>
        <HexRing core="hydration" percent={logged ? Math.max(10, pct) : 0} size={172} strokeWidth={5.5} closed={pct >= 100}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <span style={{ fontFamily: "var(--fc-font-display)", fontWeight: 700, fontSize: 28, lineHeight: 1.05, color: "var(--fc-text)", fontVariantNumeric: "tabular-nums" }}>
              {logged ? `${pct}%` : "0%"}
            </span>
            <span style={{ ...F.data, color: "var(--fc-text-muted)", fontWeight: 600 }}>
              {formatLitres(waterMl)} of {formatLitres(waterTargetMl)} L
            </span>
          </div>
        </HexRing>
        {logged ? (
          <>
            <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0, maxWidth: 320 }}>
              {drinksLeft === 0
                ? "Hydration target closed for today. Your streak starts today."
                : drinksLeft === 1
                  ? "1 more drink closes it today. Your streak starts today."
                  : `${drinksLeft} more drinks closes it today. Your streak starts today.`}
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              <span style={{ padding: "8px 14px", borderRadius: 999, background: "var(--fc-accent-soft)", color: "var(--fc-accent-text)", fontWeight: 700, fontSize: 14 }}>
                +10 XP
              </span>
              <span
                aria-label={formatStreakLabel(1)}
                style={{ padding: "8px 14px", borderRadius: 999, background: "var(--fc-surface)", color: "var(--fc-text)", fontWeight: 700, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <span>1-day streak</span>
                <StreakIcon size={16} />
              </span>
            </div>
          </>
        ) : (
          <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0, maxWidth: 320 }}>
            Tap once to start today's Hydration core and kick off your streak.
          </p>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {!logged ? (
          <>
            <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={onLogWater}>
              Log a glass of water
            </button>
            {pending.canCode && (
              <button type="button" className="fc-btn-secondary" style={{ width: "100%" }} onClick={onScanCan}>
                Scan a can
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={onContinue}>
              Continue
            </button>
            <button type="button" onClick={() => void shareProgress()} style={{ background: "transparent", border: 0, color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}>
              Share
            </button>
          </>
        )}
      </div>
    </>
  );
}

export function SaveProgressStep({
  pending,
  age,
  onToggleHealth,
  onToggleMarketing,
  onCommit,
  onOpenPrivacy,
}: {
  pending: PendingOnboarding;
  age: number;
  onToggleHealth: (v: boolean) => void;
  onToggleMarketing: (v: boolean) => void;
  onCommit: (provider: "apple" | "google" | "email", firstName?: string) => void;
  onOpenPrivacy: () => void;
}) {
  const [emailMode, setEmailMode] = useState(false);
  const [firstName, setFirstName] = useState("");
  const defaults = ageBandDefaults(age);
  const disabled = !pending.healthConsent;
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h1 style={h1Style}>Save your progress</h1>
          <p style={{ ...F.sub, margin: 0 }}>Keep your plan, streak and points.</p>
        </div>
        {pending.canCode && (
          <div style={{ padding: "10px 14px", borderRadius: 12, background: "var(--fc-accent-soft)", color: "var(--fc-accent-text)", fontSize: 14, fontWeight: 600 }}>
            +10 points from your can will be added now.
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer", padding: 14, borderRadius: 14, background: "var(--fc-surface)" }}>
            <input
              type="checkbox"
              checked={pending.healthConsent}
              onChange={(e) => onToggleHealth(e.target.checked)}
              style={{ width: 22, height: 22, marginTop: 2, accentColor: "#5802ae", flexShrink: 0 }}
            />
            <span style={{ fontSize: 15, lineHeight: 1.45 }}>
              I agree 4Core uses my health and training data to build my plan.
            </span>
          </label>
          {!defaults.hideMarketingCheckbox && (
            <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer", padding: 14, borderRadius: 14, background: "var(--fc-surface)" }}>
              <input
                type="checkbox"
                checked={pending.marketingConsent}
                onChange={(e) => onToggleMarketing(e.target.checked)}
                style={{ width: 22, height: 22, marginTop: 2, accentColor: "#5802ae", flexShrink: 0 }}
              />
              <span style={{ fontSize: 15, lineHeight: 1.45, color: "var(--fc-text-muted)" }}>
                Send me offers and news
              </span>
            </label>
          )}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button type="button" className="fc-btn" style={{ width: "100%" }} disabled={disabled} onClick={() => onCommit("apple")}>
          Continue with Apple
        </button>
        <button type="button" className="fc-btn-secondary" style={{ width: "100%" }} disabled={disabled} onClick={() => onCommit("google")}>
          Continue with Google
        </button>
        {!emailMode ? (
          <button type="button" className="fc-btn-secondary" style={{ width: "100%" }} disabled={disabled} onClick={() => setEmailMode(true)}>
            Use email
          </button>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, borderRadius: 14, background: "var(--fc-surface)" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--fc-text-muted)" }}>First name</span>
              <input
                type="text"
                placeholder="Alex"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                style={{
                  height: 48,
                  padding: "0 14px",
                  borderRadius: 10,
                  border: "1px solid var(--fc-border-strong)",
                  background: "var(--fc-input-bg)",
                  color: "var(--fc-text)",
                  fontSize: 16,
                  fontWeight: 500,
                }}
              />
            </label>
            <button
              type="button"
              className="fc-btn"
              style={{ width: "100%" }}
              disabled={disabled}
              onClick={() => onCommit("email", firstName.trim() || "Alex")}
            >
              Continue with email
            </button>
          </div>
        )}
        <button type="button" onClick={onOpenPrivacy} style={{ background: "transparent", border: 0, color: "var(--fc-text-muted)", fontSize: 14, fontWeight: 600, minHeight: 44 }}>
          Privacy and terms
        </button>
      </div>
    </>
  );
}

export function InvitePostSignupStep({
  invite,
  age,
  onJoin,
  onSkip,
}: {
  invite: InviteProfile;
  age: number;
  onJoin: () => void;
  onSkip: () => void;
}) {
  const allowed = ageBandDefaults(age).canJoinSquad;
  if (!allowed) {
    return (
      <>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 20 }}>
          <h1 style={h1Style}>You're all set</h1>
          <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>
            You can train, log and earn points like everyone else.
          </p>
          <div style={{ ...surfaceCard, flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <InfoIcon size={20} color="var(--fc-accent-text)" style={{ marginTop: 2 }} />
            <p style={{ ...F.sub, margin: 0 }}>
              Squads open up when you're 16. Nothing about you is shared with {invite.inviterName}.
            </p>
          </div>
        </div>
        <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={onSkip}>
          Go to Today
        </button>
      </>
    );
  }

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h1 style={h1Style}>Join {invite.inviterName}'s squad?</h1>
          <p style={{ ...F.sub, margin: 0 }}>
            Train together, see each other's streaks and take on weekly challenges.
          </p>
        </div>
        <div style={surfaceCard}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>{invite.squadName}</div>
          {invite.members.map((m) => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "4px 0" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 34, height: 34, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>
                  {m.initials}
                </span>
                <span style={{ fontWeight: 600, fontSize: 16 }}>{m.name}</span>
              </span>
              <StreakBadge days={m.streak} size={16} fontSize={14} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "0 4px" }}>
          <InfoIcon size={18} color="var(--fc-text-muted)" style={{ marginTop: 2 }} />
          <p style={{ ...F.sub, margin: 0 }}>
            Squad members see your first name, streak and XP. Nothing else.
          </p>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={onJoin}>
          Join squad
        </button>
        <button type="button" onClick={onSkip} style={{ background: "transparent", border: 0, color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}>
          Not now
        </button>
      </div>
    </>
  );
}