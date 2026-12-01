import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import "../designs/4core-styles.css";
import { FourMark, FourSplash } from "@/components/fc/Brand";
import { BackIcon, InfoIcon } from "@/components/fc/icons";
import { FirstLogStep, InvitePostSignupStep, PlanPreviewStep, SaveProgressStep } from "@/components/fc/OnboardingSteps";
import { F, Sheet } from "@/components/fc/ui";
import { ageOf, parseDob, todayKey } from "@/lib/fc/data";
import { FRESH_PROFILE, computeTargets } from "@/lib/fc/goals";
import { pageHead } from "@/lib/fc/head";
import {
  ONBOARDING_GOALS,
  TRAINING_TIME_SLOTS,
  formatQuestionProgress,
  inviteByCode,
} from "@/lib/fc/onboarding";
import { useDemo, useHydrated } from "@/lib/fc/store";

export const Route = createFileRoute("/onboarding")({
  validateSearch: (search: Record<string, unknown>): { can?: string; invite?: string } => {
    const can = typeof search["can"] === "string" && search["can"].trim() ? search["can"].trim() : "";
    const invite = typeof search["invite"] === "string" && search["invite"].trim() ? search["invite"].trim() : "";
    const out: { can?: string; invite?: string } = {};
    if (can) out.can = can;
    if (invite) out.invite = invite;
    return out;
  },
  head: pageHead("Get started", "Fuel, train and recover. Every angle, one app."),
  component: Onboarding,
});

const h1Style = {
  fontFamily: "var(--fc-font-display)",
  fontWeight: 700,
  fontStyle: "normal" as const,
  textTransform: "none" as const,
  fontSize: "clamp(30px, 8vw, 40px)",
  lineHeight: 1.1,
  margin: 0,
};

const fieldInput = {
  height: 60,
  width: "100%",
  border: "1px solid var(--fc-border-strong)",
  borderRadius: 12,
  background: "var(--fc-input-bg)",
  color: "var(--fc-text)",
  fontFamily: "var(--fc-font-body)",
  fontVariantNumeric: "tabular-nums",
  fontSize: 22,
  fontWeight: 600,
  textAlign: "center" as const,
  outline: "none",
};

function Onboarding() {
  const hydrated = useHydrated();
  const search = Route.useSearch();
  const s = useDemo();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [signInOpen, setSignInOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [postInviteStep, setPostInviteStep] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (search.can && s.pendingOnboarding.canCode !== search.can) {
      s.updatePendingOnboarding({ canCode: search.can });
    }
    if (search.invite && s.pendingOnboarding.inviteCode !== search.invite) {
      s.updatePendingOnboarding({ inviteCode: search.invite });
    }
  }, [hydrated, search.can, search.invite]);

  if (!hydrated) return <FourSplash />;
  if (s.onboarded && !postInviteStep) return <Navigate to="/today" />;

  const pending = s.pendingOnboarding;
  const step = Math.max(0, Math.min(6, s.onboardStep));
  const invite = inviteByCode(search.invite ?? pending.inviteCode);
  const parsedDob = parseDob(pending.dob);
  const pendingAge = parsedDob ? ageOf(parsedDob) : 18;
  const todayWater = s.waterMl[todayKey()] ?? 0;
  const starterWaterTarget = computeTargets(
    { ...FRESH_PROFILE, goal: pending.goal ?? "build", trainingDays: pending.trainingDays },
    pendingAge,
    true,
  ).waterMl;

  const go = (next: number) => {
    setErr("");
    s.set({ onboardStep: next });
  };

  const skip = () => {
    s.skipToDemo();
    void nav({ to: "/today" });
  };

  const validateDobAndNext = () => {
    const dt = parseDob(pending.dob);
    if (!dt) {
      setErr("Enter a real date (DD MM YYYY).");
      return;
    }
    if (ageOf(dt) < 13) {
      setErr("You need to be 13 or over to use the app.");
      return;
    }
    go(2);
  };

  const handleCommit = (provider: "apple" | "google" | "email", firstName?: string) => {
    const res = s.commitOnboarding(firstName ? { provider, firstName } : { provider });
    if (!res.ok) {
      toast.error(res.reason ?? "Could not save your progress");
      return;
    }
    if (invite) {
      setPostInviteStep(true);
      return;
    }
    void nav({ to: "/today" });
  };

  const handleJoinSquad = () => {
    if (!invite) {
      void nav({ to: "/today" });
      return;
    }
    const res = s.joinInvitedSquad(invite.code);
    if (res.ok) toast.success(`Joined ${res.squadName}`);
    setPostInviteStep(false);
    void nav({ to: "/today" });
  };

  const showBack = !postInviteStep && step > 0;

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", color: "var(--fc-text)" }}>
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          margin: "0 auto",
          padding: "max(16px, env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))",
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 5 }} role="progressbar" aria-valuenow={postInviteStep ? 7 : step + 1} aria-valuemin={1} aria-valuemax={7} aria-label={`Step ${postInviteStep ? 7 : step + 1} of 7`}>
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 999,
                  background: postInviteStep || idx <= step ? "#5802ae" : "var(--fc-border-strong)",
                  transition: "background 220ms",
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
            {showBack ? (
              <button
                type="button"
                aria-label="Back"
                onClick={() => go(step - 1)}
                style={{ width: 44, height: 44, minHeight: 44, marginLeft: -10, border: 0, background: "transparent", color: "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
              >
                <BackIcon size={22} />
              </button>
            ) : (
              <span />
            )}
            {step === 0 && !postInviteStep && (
              <button
                type="button"
                onClick={skip}
                style={{ border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 14, fontWeight: 600, padding: "0 4px" }}
              >
                Skip to demo
              </button>
            )}
          </div>
        </div>

        <div key={postInviteStep ? "invite-done" : step} className="fc-page" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 28 }}>
          {postInviteStep && invite ? (
            <InvitePostSignupStep
              invite={invite}
              age={pendingAge}
              onJoin={handleJoinSquad}
              onSkip={() => {
                setPostInviteStep(false);
                void nav({ to: "/today" });
              }}
            />
          ) : step === 0 ? (
            <>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 20 }}>
                {invite ? (
                  <span style={{ width: 88, height: 88, borderRadius: 999, background: "#5802ae", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--fc-font-display)", fontWeight: 700, fontSize: 38 }}>
                    {invite.inviterInitials}
                  </span>
                ) : (
                  <FourMark size={88} color="var(--fc-text)" />
                )}
                {(search.can || pending.canCode) && (
                  <span style={{ padding: "8px 14px", borderRadius: 999, background: "var(--fc-accent-soft)", color: "var(--fc-accent-text)", fontSize: 14, fontWeight: 700 }}>
                    +10 points waiting from your can
                  </span>
                )}
                <h1 style={h1Style}>
                  {invite ? `${invite.inviterName} invited you to train together` : "Fuel, train and recover."}
                </h1>
                <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0, maxWidth: 300 }}>
                  {invite ? `Set up in a minute, then join ${invite.inviterName}'s squad.` : "Every angle, one app."}
                </p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={() => go(1)}>
                  Get started
                </button>
                <button
                  type="button"
                  onClick={() => setSignInOpen(true)}
                  style={{ border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}
                >
                  I already have an account
                </button>
              </div>
            </>
          ) : step === 1 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <h1 style={h1Style}>When's your birthday?</h1>
                  <p style={{ ...F.sub, margin: 0 }}>So we keep your plan and offers right for your age.</p>
                </div>
                <div className="fc-dob" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr", gap: 10 }}>
                  {(["d", "m", "y"] as const).map((key) => (
                    <label key={key} style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "var(--fc-text-muted)" }}>
                        {key === "d" ? "Day" : key === "m" ? "Month" : "Year"}
                      </span>
                      <input
                        inputMode="numeric"
                        maxLength={key === "y" ? 4 : 2}
                        placeholder={key === "d" ? "DD" : key === "m" ? "MM" : "YYYY"}
                        value={pending.dob[key]}
                        onChange={(event) => {
                          setErr("");
                          s.updatePendingOnboarding({ dob: { ...pending.dob, [key]: event.target.value.replace(/\D/g, "") } });
                        }}
                        style={{ ...fieldInput, borderColor: err ? "var(--fc-danger)" : "var(--fc-border-strong)" }}
                      />
                    </label>
                  ))}
                </div>
                {err && <div role="alert" style={{ color: "#ffffff", background: "#b40036", padding: "10px 12px", borderRadius: 10, fontSize: 14 }}>{err}</div>}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, background: "var(--fc-surface)" }}>
                  <InfoIcon size={18} color="var(--fc-accent-text)" style={{ marginTop: 2 }} />
                  <p style={{ ...F.sub, margin: 0 }}>
                    Under 18? Social and offers stay off until you choose to turn them on.
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={validateDobAndNext}>
                  Next
                </button>
                <span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(1)}</span>
              </div>
            </>
          ) : step === 2 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <h1 style={h1Style}>What's your main goal?</h1>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {ONBOARDING_GOALS.map((g) => {
                    const active = pending.goal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          s.updatePendingOnboarding({ goal: g.id });
                          go(3);
                        }}
                        style={{
                          textAlign: "left",
                          padding: 18,
                          borderRadius: 16,
                          border: active ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)",
                          background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)",
                          color: "var(--fc-text)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <span style={{ fontWeight: 700, fontSize: 17 }}>{g.label}</span>
                        <span style={{ ...F.sub }}>{g.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(2)}</span>
            </>
          ) : step === 3 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <h1 style={h1Style}>How often do you train?</h1>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                    {[2, 3, 4, 5, 6].map((n) => {
                      const active = pending.trainingDays === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          aria-pressed={active}
                          onClick={() => s.updatePendingOnboarding({ trainingDays: n })}
                          style={{
                            height: 56,
                            borderRadius: 14,
                            border: active ? "2px solid #5802ae" : "1px solid var(--fc-border)",
                            background: active ? "#5802ae" : "var(--fc-surface)",
                            color: active ? "#ffffff" : "var(--fc-text)",
                            fontFamily: "var(--fc-font-display)",
                            fontWeight: 700,
                            fontSize: 22,
                          }}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  <span style={{ ...F.sub, fontSize: 14 }}>days a week</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>Usually train</div>
                  {TRAINING_TIME_SLOTS.map((slot) => {
                    const active = pending.timeSlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => s.updatePendingOnboarding({ timeSlot: slot.id })}
                        style={{
                          padding: "14px 16px",
                          borderRadius: 14,
                          border: active ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)",
                          background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)",
                          color: "var(--fc-text)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          fontWeight: 600,
                          fontSize: 16,
                        }}
                      >
                        <span>{slot.label}</span>
                        <span style={{ ...F.data, color: "var(--fc-text-muted)" }}>{slot.time}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={() => go(4)}>
                  Build my plan
                </button>
                <span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(3)}</span>
              </div>
            </>
          ) : step === 4 ? (
            <PlanPreviewStep pending={pending} onConfirm={() => go(5)} onChangeGoal={() => go(2)} />
          ) : step === 5 ? (
            <FirstLogStep
              pending={pending}
              waterMl={todayWater}
              waterTargetMl={starterWaterTarget}
              onLogWater={() => s.recordOnboardingFirstDrink()}
              onContinue={() => go(6)}
              onScanCan={() => {
                s.recordOnboardingFirstDrink();
                toast.success("Can queued. +10 points will be credited on sign-in.");
              }}
            />
          ) : (
            <SaveProgressStep
              pending={pending}
              age={pendingAge}
              onToggleHealth={(v) => s.updatePendingOnboarding({ healthConsent: v })}
              onToggleMarketing={(v) => s.updatePendingOnboarding({ marketingConsent: v })}
              onCommit={handleCommit}
              onOpenPrivacy={() => setPrivacyOpen(true)}
            />
          )}
        </div>
      </div>

      <Sheet open={signInOpen} onClose={() => setSignInOpen(false)} title="Sign in">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ ...F.sub, margin: 0 }}>Demo sign-in loads your existing 4Core account.</p>
          <button type="button" className="fc-btn" onClick={() => { setSignInOpen(false); skip(); }}>Continue with Apple</button>
          <button type="button" className="fc-btn-secondary" onClick={() => { setSignInOpen(false); skip(); }}>Continue with Google</button>
          <button type="button" className="fc-btn-secondary" onClick={() => { setSignInOpen(false); skip(); }}>Use email</button>
        </div>
      </Sheet>

      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title="Privacy and terms">
        <p style={{ ...F.body, margin: 0 }}>
          4Core uses your training and nutrition logs to calculate daily targets and coaching. Food and body data stay private and are never shared with friends or squads. You can export or delete your data any time in Profile.
        </p>
      </Sheet>
    </div>
  );
}
