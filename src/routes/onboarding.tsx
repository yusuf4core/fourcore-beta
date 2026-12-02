import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import "../designs/4core-styles.css";
import { FourMark, FourSplash } from "@/components/fc/Brand";
import { BackIcon, InfoIcon } from "@/components/fc/icons";
import { FirstLogStep, PlanPreviewStep, SaveProgressStep } from "@/components/fc/OnboardingSteps";
import { AppleComingSoonButton, EmailAuthForm, GoogleButton } from "@/components/fc/AuthControls";
import { F, Sheet } from "@/components/fc/ui";
import { ageOf, parseDob, todayKey } from "@/lib/fc/data";
import { FRESH_PROFILE, computeTargets } from "@/lib/fc/goals";
import { pageHead } from "@/lib/fc/head";
import { ONBOARDING_GOALS, TRAINING_TIME_SLOTS, formatQuestionProgress } from "@/lib/fc/onboarding";
import { useDemo, useHydrated } from "@/lib/fc/store";
import { useAuth } from "@/lib/fc/auth-store";
import { saveOnboardingToCloud } from "@/lib/fc/cloud";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { invite?: string; signin?: string } => {
    const invite = typeof search["invite"] === "string" && search["invite"].trim() ? search["invite"].trim() : "";
    const signin = search["signin"] === "1" ? "1" : "";
    const out: { invite?: string; signin?: string } = {};
    if (invite) out.invite = invite;
    if (signin) out.signin = signin;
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
  const user = useAuth((state) => state.user);
  const authLoading = useAuth((state) => state.loading);
  const cloudReadyFor = useAuth((state) => state.cloudReadyFor);
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [signInOpen, setSignInOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [inviteName, setInviteName] = useState("");

  const pending = s.pendingOnboarding;
  const step = Math.max(0, Math.min(6, s.onboardStep));
  const parsedDob = parseDob(pending.dob);
  const pendingAge = parsedDob ? ageOf(parsedDob) : 18;
  const todayWater = s.waterMl[todayKey()] ?? 0;
  const starterWaterTarget = computeTargets({ ...FRESH_PROFILE, goal: pending.goal ?? "build", trainingDays: pending.trainingDays }, pendingAge, true).waterMl;

  const go = (next: number) => {
    setErr("");
    s.set({ onboardStep: next });
  };

  const saveProgress = async (firstName?: string) => {
    if (saving) return;
    setSaving(true);
    setErr("");
    const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
    if (userError || !currentUser) {
      setSaving(false);
      setErr("Sign in first, then save your progress.");
      return;
    }
    const result = await saveOnboardingToCloud(currentUser, firstName);
    setSaving(false);
    if (!result.ok) {
      setErr(result.reason ?? "Could not save your progress. Try again.");
      return;
    }
    toast.success("Your progress is saved");
    void nav({ to: "/today", replace: true });
  };

  useEffect(() => {
    if (!hydrated) return;
    if (search.invite && s.pendingOnboarding.inviteCode !== search.invite) {
      s.updatePendingOnboarding({ inviteCode: search.invite });
      void supabase.rpc("preview_friend_invite", { _code: search.invite }).then(({ data }) => {
        const name = data?.[0]?.first_name;
        if (name) setInviteName(name);
      });
    }
    if (search.signin) setSignInOpen(true);
  }, [hydrated, search.invite, search.signin]);

  useEffect(() => {
    if (!hydrated || !user || s.onboarded || step !== 6 || !pending.healthConsent || confirmationSent || saving) return;
    void saveProgress();
  }, [user?.id, hydrated]);

  if (!hydrated || authLoading || (user && cloudReadyFor !== user.id)) return <FourSplash />;
  if (s.onboarded) return <Navigate to="/today" replace />;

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

  const showBack = step > 0 && !confirmationSent;

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", color: "var(--fc-text)" }}>
      <div style={{ width: "100%", maxWidth: 480, margin: "0 auto", padding: "max(16px, env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))", minHeight: "100dvh", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 5 }} role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={7} aria-label={`Step ${step + 1} of 7`}>
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => <div key={idx} style={{ flex: 1, height: 3, borderRadius: 999, background: idx <= step ? "#5802ae" : "var(--fc-border-strong)", transition: "background 220ms" }} />)}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
            {showBack ? <button type="button" aria-label="Back" onClick={() => go(step - 1)} style={{ width: 44, height: 44, minHeight: 44, marginLeft: -10, border: 0, background: "transparent", color: "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><BackIcon size={22} /></button> : <span />}
          </div>
        </div>

        <div key={confirmationSent ? "confirm-email" : step} className="fc-page" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 28 }}>
          {confirmationSent ? (
            <>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
                <FourMark size={64} color="var(--fc-text)" />
                <h1 style={h1Style}>Check your email</h1>
                <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>Tap the confirmation link, then come back here. Your plan and first water log will save automatically.</p>
              </div>
              <button type="button" className="fc-btn-secondary" onClick={() => { setConfirmationSent(false); setSignInOpen(true); }}>I've confirmed. Sign in</button>
            </>
          ) : step === 0 ? (
            <>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 20 }}>
                <FourMark size={88} color="var(--fc-text)" />
                <h1 style={h1Style}>{inviteName ? `${inviteName} invited you to 4Core` : "Fuel, train and recover."}</h1>
                <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0, maxWidth: 300 }}>{inviteName ? "Set up in a minute, then connect with your friend." : "Every angle, one app."}</p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={() => go(1)}>Get started</button>
                <button type="button" onClick={() => setSignInOpen(true)} style={{ border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}>I already have an account</button>
              </div>
            </>
          ) : step === 1 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div><h1 style={h1Style}>When's your birthday?</h1><p style={{ ...F.sub, margin: "6px 0 0" }}>So we keep your plan and social settings right for your age.</p></div>
                <div className="fc-dob" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr", gap: 10 }}>
                  {(["d", "m", "y"] as const).map((key) => <label key={key} style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 600, color: "var(--fc-text-muted)" }}>{key === "d" ? "Day" : key === "m" ? "Month" : "Year"}</span><input inputMode="numeric" maxLength={key === "y" ? 4 : 2} placeholder={key === "d" ? "DD" : key === "m" ? "MM" : "YYYY"} value={pending.dob[key]} onChange={(event) => { setErr(""); s.updatePendingOnboarding({ dob: { ...pending.dob, [key]: event.target.value.replace(/\D/g, "") } }); }} style={{ ...fieldInput, borderColor: err ? "var(--fc-danger)" : "var(--fc-border-strong)" }} /></label>)}
                </div>
                {err && <div role="alert" style={{ color: "var(--fc-danger)", padding: "10px 12px", borderRadius: 10, fontSize: 14 }}>{err}</div>}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, background: "var(--fc-surface)" }}><InfoIcon size={18} color="var(--fc-accent-text)" style={{ marginTop: 2 }} /><p style={{ ...F.sub, margin: 0 }}>Under 16? Social stays locked. At 16 to 17 it stays off until you turn it on.</p></div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}><button type="button" className="fc-btn" style={{ width: "100%" }} onClick={validateDobAndNext}>Next</button><span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(1)}</span></div>
            </>
          ) : step === 2 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}><h1 style={h1Style}>What's your main goal?</h1><div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{ONBOARDING_GOALS.map((goal) => {
                const active = pending.goal === goal.id;
                return <button key={goal.id} type="button" aria-pressed={active} onClick={() => { s.updatePendingOnboarding({ goal: goal.id }); go(3); }} style={{ textAlign: "left", padding: 18, borderRadius: 16, border: active ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)", color: "var(--fc-text)", display: "flex", flexDirection: "column", gap: 4 }}><span style={{ fontWeight: 700, fontSize: 17 }}>{goal.label}</span><span style={{ ...F.sub }}>{goal.desc}</span></button>;
              })}</div></div>
              <span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(2)}</span>
            </>
          ) : step === 3 ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div><h1 style={h1Style}>How often do you train?</h1><div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, marginTop: 16 }}>{[2, 3, 4, 5, 6].map((n) => {
                  const active = pending.trainingDays === n;
                  return <button key={n} type="button" aria-pressed={active} onClick={() => s.updatePendingOnboarding({ trainingDays: n })} style={{ height: 56, borderRadius: 14, border: active ? "2px solid #5802ae" : "1px solid var(--fc-border)", background: active ? "#5802ae" : "var(--fc-surface)", color: active ? "#ffffff" : "var(--fc-text)", fontFamily: "var(--fc-font-display)", fontWeight: 700, fontSize: 22 }}>{n}</button>;
                })}</div><span style={{ ...F.sub, fontSize: 14 }}>days a week</span></div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><div style={{ fontWeight: 700, fontSize: 16 }}>Usually train</div>{TRAINING_TIME_SLOTS.map((slot) => {
                  const active = pending.timeSlot === slot.id;
                  return <button key={slot.id} type="button" aria-pressed={active} onClick={() => s.updatePendingOnboarding({ timeSlot: slot.id })} style={{ padding: "14px 16px", borderRadius: 14, border: active ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)", color: "var(--fc-text)", display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 600, fontSize: 16 }}><span>{slot.label}</span><span style={{ ...F.data, color: "var(--fc-text-muted)" }}>{slot.time}</span></button>;
                })}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}><button type="button" className="fc-btn" style={{ width: "100%" }} onClick={() => go(4)}>Build my plan</button><span style={{ ...F.sub, textAlign: "center", fontSize: 13 }}>{formatQuestionProgress(3)}</span></div>
            </>
          ) : step === 4 ? (
            <PlanPreviewStep pending={pending} onConfirm={() => go(5)} onChangeGoal={() => go(2)} />
          ) : step === 5 ? (
            <FirstLogStep pending={pending} waterMl={todayWater} waterTargetMl={starterWaterTarget} onLogWater={() => s.recordOnboardingFirstDrink()} onContinue={() => go(6)} onScanCan={() => undefined} />
          ) : (
            <SaveProgressStep pending={pending} age={pendingAge} saving={saving} signedIn={Boolean(user)} error={err} onToggleHealth={(v) => s.updatePendingOnboarding({ healthConsent: v })} onToggleMarketing={(v) => s.updatePendingOnboarding({ marketingConsent: v })} onCommit={(_provider, firstName) => void saveProgress(firstName)} onEmailConfirmation={() => setConfirmationSent(true)} onOpenPrivacy={() => setPrivacyOpen(true)} />
          )}
        </div>
      </div>

      <Sheet open={signInOpen} onClose={() => setSignInOpen(false)} title="Sign in">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ ...F.sub, margin: 0 }}>Sign in to sync your real 4Core account on this device.</p>
          <GoogleButton />
          <AppleComingSoonButton />
          <EmailAuthForm mode="sign-in" onSignedIn={() => setSignInOpen(false)} />
        </div>
      </Sheet>

      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title="Privacy and terms">
        <p style={{ ...F.body, margin: 0 }}>4Core uses your training and nutrition logs to calculate targets and coaching. Food and body data stay private. Friends and squad members only see your first name, streak and weekly XP.</p>
        <div style={{ display: "flex", gap: 16 }}><Link to="/privacy" style={{ color: "var(--fc-accent-text)", fontWeight: 600 }}>Privacy notice</Link><Link to="/terms" style={{ color: "var(--fc-accent-text)", fontWeight: 600 }}>Terms</Link></div>
      </Sheet>
    </div>
  );
}
