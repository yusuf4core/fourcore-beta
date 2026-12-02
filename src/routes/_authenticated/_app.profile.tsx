import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { GroupBadges } from "@/components/fc/GroupLeader";
import { AppsList } from "@/components/fc/Apps";
import { FeedbackForm } from "@/components/fc/FeedbackForm";
import { HelpSection } from "@/components/fc/Help";
import { WeeklyRecapStory } from "@/components/fc/WeeklyRecapStory";
import { ComingSoonInfo, DisabledFeatureRow } from "@/components/fc/ComingSoon";
import { Chip, EmptyState, F, PageHeader, Sheet, ToggleRow, body, card } from "@/components/fc/ui";
import { deliverFile } from "@/lib/fc/download";
import { EQUIPMENT_TYPES } from "@/lib/fc/exercises";
import { ACTIVITIES, DIETS, GOALS, activityLabel, computeTargets, dietLabel, goalLabel } from "@/lib/fc/goals";
import { pageHead } from "@/lib/fc/head";
import { isUnder16, useDemo, userAge } from "@/lib/fc/store";
import type { AppearanceMode } from "@/lib/fc/theme";
import { useAuth } from "@/lib/fc/auth-store";
import { deleteMyAccount, exportMyAccount } from "@/lib/fc/account.functions";
import { supabase } from "@/integrations/supabase/client";
import { parseDob } from "@/lib/fc/data";

type ProfileView = "account" | "settings" | "privacy" | "goals" | "apps" | "notifications" | "help" | "data";
const VIEWS: ProfileView[] = ["account", "settings", "privacy", "goals", "apps", "notifications", "help", "data"];

export const Route = createFileRoute("/_authenticated/_app/profile")({
  validateSearch: (search): { view?: ProfileView } => {
    const candidate = typeof search["view"] === "string" ? search["view"] : "";
    return VIEWS.includes(candidate as ProfileView) ? { view: candidate as ProfileView } : {};
  },
  head: pageHead("Profile", "Your real account, targets, privacy, notifications and data controls."),
  component: Profile,
});

const VIEW_COPY: Record<ProfileView, { title: string; desc: string }> = {
  account: { title: "Account", desc: "Name, date of birth, units and consents" },
  settings: { title: "Settings", desc: "Appearance, Simple mode and training time" },
  privacy: { title: "Privacy and social", desc: "Control friend and group access" },
  goals: { title: "Goals", desc: "Body stats, training days and daily targets" },
  apps: { title: "Apps", desc: "Native health and wearable connections" },
  notifications: { title: "Notifications", desc: "In-app digest, reminders and quiet hours" },
  help: { title: "Help", desc: "How 4Core works and plain-English terms" },
  data: { title: "Your data", desc: "Export or permanently delete your account" },
};

function Profile() {
  const s = useDemo();
  const nav = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuth((state) => state.user);
  const search = Route.useSearch();
  const [view, setView] = useState<ProfileView | null>(search.view ?? null);
  const [sheet, setSheet] = useState<"delete" | "goals" | "feedback" | "install" | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [messagingEnabled, setMessagingEnabled] = useState(false);
  useEffect(() => { if (user) void supabase.from("profiles").select("messaging_enabled").eq("id", user.id).single().then(({ data }) => setMessagingEnabled(data?.messaging_enabled ?? false)); }, [user?.id]);
  const setMessaging = async (enabled: boolean) => {
    if (!user || isUnder16(s.dob)) return;
    const { error } = await supabase.from("profiles").update({ messaging_enabled: enabled }).eq("id", user.id);
    if (error) toast.error("Could not update messaging."); else { setMessagingEnabled(enabled); window.dispatchEvent(new Event("fc-chats-changed")); toast.success(enabled ? "Messaging on" : "Messaging off"); }
  };
  const under16 = isUnder16(s.dob);
  const age = userAge(s.dob);
  const trainTargets = computeTargets(s.profile, age, true);
  const restTargets = computeTargets(s.profile, age, false);
  const setP = (patch: Partial<typeof s.profile>) => s.set({ profile: { ...s.profile, ...patch } });
  const dob = s.dob ? `${s.dob.d.padStart(2, "0")}/${s.dob.m.padStart(2, "0")}/${s.dob.y}` : "Not set";
  const initials = s.name.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();

  const saveAccount = async () => {
    if (!user || !parseDob(s.dob ?? { d: "", m: "", y: "" })) {
      toast.error("Check your name and date of birth");
      return;
    }
    setBusy(true);
    const isoDob = `${s.dob?.y}-${s.dob?.m.padStart(2, "0")}-${s.dob?.d.padStart(2, "0")}`;
    const { error } = await supabase.from("profiles").update({ display_name: s.name.trim(), date_of_birth: isoDob, units: s.profile.units ?? "metric", updated_at: new Date().toISOString() }).eq("id", user.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Account details saved");
  };

  const saveTargets = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ goal: s.profile.goal, training_days: s.profile.trainingDays, height_cm: s.profile.heightCm, weight_kg: s.profile.weightKg, units: s.profile.units ?? "metric", updated_at: new Date().toISOString() }).eq("id", user.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    s.set({ profilePersonalised: true });
    setSheet(null);
    toast.success("Targets personalised");
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const payload = await exportMyAccount();
      await deliverFile(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }), "4core-my-data.json");
      toast.success("Data export downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export your data");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setBusy(false);
    void nav({ to: "/onboarding", replace: true });
  };

  const deleteAccount = async () => {
    if (deleteText !== "DELETE") return;
    setBusy(true);
    try {
      await deleteMyAccount();
      await supabase.auth.signOut({ scope: "local" });
      setSheet(null);
      void nav({ to: "/onboarding", replace: true });
    } catch (error) {
      setBusy(false);
      toast.error(error instanceof Error ? error.message : "Could not delete your account");
    }
  };

  const setSocial = async (enabled: boolean) => {
    if (!user || under16) return;
    s.setPrivacy({ visibility: enabled ? "friends" : "private", leagues: false, shareWorkouts: false, sharePrs: false, shareStreak: enabled, shareLevel: false });
    const { error } = await supabase.from("profiles").update({ social_enabled: enabled }).eq("id", user.id);
    if (error) toast.error(error.message);
    else toast.success(enabled ? "Social turned on" : "Social turned off");
  };

  const title = view ? VIEW_COPY[view].title : "Profile";
  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title={title} onBack={view ? () => setView(null) : undefined} backLabel="Profile" />
      <div style={body}>
        <div key={view ?? "main"} className="fc-seg-panel" style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column" }}>
          {!view && <>
            <section style={{ ...card, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                <div style={{ width: 56, height: 56, flexShrink: 0, borderRadius: 999, background: "#5802ae", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", ...F.num, fontSize: 20 }}>{initials}</div>
                <div style={{ minWidth: 0 }}><h2 style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}>{s.name}</h2><div style={{ ...F.sub, overflowWrap: "anywhere", marginTop: 4 }}>{s.email}</div><div style={{ ...F.sub, marginTop: 4 }}>Level {Math.max(1, Math.floor(s.game.xp / 500) + 1)} · {s.game.xp} XP</div></div>
              </div>
              <button type="button" className="fc-btn-secondary" style={{ height: 44, minHeight: 44, padding: "0 14px", fontSize: 14 }} onClick={() => setRecapOpen(true)}>Weekly recap</button>
            </section>
            <GroupBadges />
            <section style={{ ...card, padding: 0, gap: 0, overflow: "hidden" }} aria-label="Profile settings">
              {VIEWS.map((item, index) => <button key={item} className="fc-row-btn" onClick={() => setView(item)} style={{ borderTop: index === 0 ? 0 : "1px solid var(--fc-border)", minHeight: 76 }}><span style={{ minWidth: 0 }}><span style={{ display: "block", fontWeight: 700, fontSize: 16 }}>{VIEW_COPY[item].title}</span><span style={{ ...F.sub, display: "block", marginTop: 4 }}>{VIEW_COPY[item].desc}</span></span><span style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>{item === "goals" && !s.profilePersonalised && <Chip color="#5802ae">Set up</Chip>}<span aria-hidden style={{ fontSize: 22, color: "var(--fc-text-muted)" }}>›</span></span></button>)}
            </section>
            <section style={{ ...card, marginTop: 16, padding: 0, gap: 0, overflow: "hidden" }}>
              <button className="fc-row-btn" onClick={() => window.dispatchEvent(new Event("fc-report-issue"))}><strong>Report an issue</strong><span aria-hidden>›</span></button>
              <Link className="fc-row-btn" to="/admin"><strong>Beta admin</strong><span aria-hidden>›</span></Link>
              <button className="fc-row-btn" onClick={() => setSheet("feedback")}><span style={{ textAlign: "left" }}><strong style={{ display: "block", fontSize: 16 }}>Send feedback</strong><span style={F.sub}>Tell us what you think of the beta</span></span><span aria-hidden>›</span></button>
              <button className="fc-row-btn" onClick={() => setSheet("install")}><span style={{ textAlign: "left" }}><strong style={{ display: "block", fontSize: 16 }}>Add to home screen</strong><span style={F.sub}>Install 4Core on iPhone or Android</span></span><span aria-hidden>›</span></button>
              <a className="fc-row-btn" href="https://www.4corefuel.com" target="_blank" rel="noreferrer"><span style={{ textAlign: "left" }}><strong style={{ display: "block", fontSize: 16 }}>Visit 4corefuel.com</strong><span style={F.sub}>Open the 4Core brand site in a new tab</span></span><span aria-hidden>↗</span></a>
              <Link className="fc-row-btn" to="/privacy"><span style={{ textAlign: "left" }}><strong style={{ display: "block", fontSize: 16 }}>Privacy notice</strong><span style={F.sub}>What we store and your UK GDPR rights</span></span><span aria-hidden>›</span></Link>
              <Link className="fc-row-btn" to="/terms"><span style={{ textAlign: "left" }}><strong style={{ display: "block", fontSize: 16 }}>Terms of use</strong><span style={F.sub}>The plain-English beta rules</span></span><span aria-hidden>›</span></Link>
            </section>
            <button type="button" className="fc-btn-secondary" disabled={busy} onClick={() => void signOut()} style={{ alignSelf: "flex-start", marginTop: 16 }}>Sign out</button>
            <a href="https://www.4corefuel.com" target="_blank" rel="noreferrer" style={{ ...F.sub, textAlign: "center", margin: "24px 0 8px", color: "var(--fc-text-muted)" }}>Made by 4Core</a>
          </>}

          {view === "help" && <HelpSection />}

          {view === "settings" && <>
            <section style={card}><h2 style={F.title}>Messaging</h2>{under16 ? <p style={F.body}>Messaging is for members aged 16 and over.</p> : <ToggleRow title="Messaging" desc="Allow chats with accepted friends and Groups." on={messagingEnabled} onChange={(value) => void setMessaging(value)} />}</section>
            <section style={card}><h2 style={{ ...F.bebas, margin: 0 }}>Appearance</h2><p style={{ ...F.sub, margin: 0 }}>Choose light, dark, or match your device setting.</p><div className="fc-seg-track" role="radiogroup" aria-label="Appearance">{(["light", "dark", "system"] as const).map((mode) => <button key={mode} type="button" role="radio" aria-checked={s.appearance === mode} className="fc-seg-btn" onClick={() => s.setAppearance(mode)}>{mode === "light" ? "Light" : mode === "dark" ? "Dark" : "Match device"}</button>)}</div></section>
            <section style={{ ...card, marginTop: 16 }}><h2 style={{ ...F.bebas, margin: 0 }}>Display level</h2><ToggleRow title="Advanced stats" desc="Off is Simple mode with plain-English training labels." on={s.advancedStats} onChange={(value) => s.set({ advancedStats: value })} /><DisabledFeatureRow title="Haptics and sound settings" detail="Extra vibration controls are coming soon." action={<ComingSoonInfo title="Haptics settings" detail="Choose how your phone responds to sets, rest timers and celebrations." />} /></section>
            <section style={{ ...card, marginTop: 16 }}><h2 style={{ ...F.bebas, margin: 0 }}>Equipment I have</h2><p style={{ ...F.sub, margin: 0 }}>Used to filter the exercise library and smart swaps.</p><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{EQUIPMENT_TYPES.map((eq) => { const active = s.equipmentOwned.includes(eq.id); return <button key={eq.id} type="button" aria-pressed={active} onClick={() => s.toggleEquipment(eq.id)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: active ? "1px solid #5802ae" : "1px solid var(--fc-border-strong)", background: active ? "#5802ae" : "var(--fc-surface)", color: active ? "#ffffff" : "var(--fc-text)", fontSize: 14, fontWeight: 600 }}>{eq.label}</button>; })}</div></section>
            <section style={{ ...card, marginTop: 16 }}><h2 style={{ ...F.bebas, margin: 0 }}>Usual training time</h2><label style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 220 }}><span style={F.bebas}>Default session time</span><input type="time" aria-label="Usual training time" value={s.usualTrainingTime} onChange={(event) => { s.set({ usualTrainingTime: event.target.value }); if (user) void supabase.from("profiles").update({ usual_training_time: event.target.value }).eq("id", user.id); }} style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", ...F.ocr, fontSize: 16 }} /></label></section>
          </>}

          {view === "account" && <section style={card}>
            <h2 style={{ ...F.bebas, margin: 0 }}>Account</h2>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={F.bebas}>Name</span><input value={s.name} onChange={(event) => s.set({ name: event.target.value })} style={{ minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /></label>
            <div><span style={F.bebas}>Date of birth</span><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr", gap: 8, marginTop: 6 }}>{(["d", "m", "y"] as const).map((key) => <input key={key} aria-label={key === "d" ? "Birth day" : key === "m" ? "Birth month" : "Birth year"} inputMode="numeric" maxLength={key === "y" ? 4 : 2} placeholder={key.toUpperCase()} value={s.dob?.[key] ?? ""} onChange={(event) => s.set({ dob: { d: s.dob?.d ?? "", m: s.dob?.m ?? "", y: s.dob?.y ?? "", [key]: event.target.value.replace(/\D/g, "") } })} style={{ minWidth: 0, height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", textAlign: "center", fontSize: 16 }} />)}</div><span style={F.sub}>Current: {dob}</span></div>
            <div><span style={F.bebas}>Units</span><div className="fc-seg-track" role="radiogroup" aria-label="Units">{(["metric", "imperial"] as const).map((unit) => <button key={unit} role="radio" aria-checked={(s.profile.units ?? "metric") === unit} className="fc-seg-btn" onClick={() => setP({ units: unit })}>{unit === "metric" ? "kg and cm" : "lb and ft"}</button>)}</div></div>
            <ToggleRow title="Health data consent" desc="Required for targets and coaching. Withdraw by deleting your account." on={s.consents.health} onChange={() => undefined} />
            <ToggleRow title="Marketing and offers" desc="Optional product news. Points and offers are coming soon." on={s.consents.marketing} onChange={(value) => s.set({ consents: { ...s.consents, marketing: value } })} />
            <button className="fc-btn" disabled={busy || !s.name.trim()} onClick={() => void saveAccount()}>{busy ? "Saving…" : "Save account details"}</button>
          </section>}

          {view === "privacy" && <section style={card}>
            <h2 style={{ ...F.bebas, margin: 0 }}>Social privacy</h2>
            <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>Accepted friends and group members see only your first name, current streak and weekly XP. Nothing else.</p>
            {under16 ? <EmptyState title="Social is locked under 16" message="You can still track, train and use Coach. Social opens when you are old enough." /> : <ToggleRow title="Friends and Groups" desc={age < 18 ? "Off by default at 16 to 17. Turn it on only if you want social." : "Allow friend requests and Groups."} on={s.game.privacy.visibility !== "private"} onChange={(value) => void setSocial(value)} />}
            <div style={{ padding: 12, borderRadius: 10, background: "var(--fc-surface-2)", ...F.sub, color: "var(--fc-text)" }}>Food, body data, email, date of birth, workouts and Coach chats are never shared.</div>
            <Link to="/privacy" style={{ color: "var(--fc-accent-text)", fontWeight: 700 }}>Read the full privacy notice</Link>
          </section>}

          {view === "goals" && <>
            {!s.profilePersonalised && <div style={{ marginBottom: 16 }}><EmptyState title="Starter targets active" message="Add your body stats and training days to make your targets personal." action={<button className="fc-btn" onClick={() => setSheet("goals")}>Personalise targets</button>} /></div>}
            <section style={card}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><h2 style={{ ...F.bebas, margin: 0 }}>Your goal</h2><Chip color="#5802ae">{goalLabel(s.profile.goal)}</Chip></div><p style={{ ...F.body, margin: 0 }}>{s.profile.heightCm}cm · {s.profile.weightKg}kg</p><div style={F.sub}>{s.profile.trainingDays} training days · {dietLabel(s.profile.diet)} · {activityLabel(s.profile.activity)}</div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{[{ label: "Training day", target: trainTargets }, { label: "Rest day", target: restTargets }].map(({ label, target }) => <div key={label} style={{ border: "1px solid var(--fc-border)", borderRadius: 12, padding: 16 }}><div style={F.bebas}>{label}</div><div style={{ ...F.num, fontSize: 28, marginTop: 6 }}>{target.kcal} kcal</div><div style={{ ...F.sub, marginTop: 4 }}>{target.protein}g P · {target.carbs}g C · {target.fat}g F</div></div>)}</div><button className="fc-btn" style={{ alignSelf: "flex-start" }} onClick={() => setSheet("goals")}>Edit goals</button></section>
          </>}

          {view === "apps" && <section style={{ ...card, padding: "8px 16px", gap: 0 }}><h2 style={{ ...F.bebas, margin: "12px 0 4px" }}>Connected apps</h2><p style={F.sub}>Browser tracking stays available. Native sync is not connected.</p><AppsList /></section>}

          {view === "notifications" && <section style={{ ...card, padding: "8px 16px", gap: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0 4px" }}><h2 style={{ ...F.bebas, margin: 0 }}>Notifications</h2><Chip color="#5802ae">In-app</Chip></div>
            <ToggleRow title="Morning digest" desc="One short message with your session and water goal when you open the app." on={s.notif.morningDigest !== false} onChange={(value) => s.set({ notif: { ...s.notif, morningDigest: value, coach: value } })} />
            <ToggleRow title="Session reminders" desc="Pre-session fuel and training reminders inside the app." on={s.notif.sessionReminders !== false} onChange={(value) => s.set({ notif: { ...s.notif, sessionReminders: value, training: value, fuel: value } })} />
            <ToggleRow title="Streak at risk" desc="An evening message in your notification centre." on={s.notif.streakAtRisk !== false} onChange={(value) => s.set({ notif: { ...s.notif, streakAtRisk: value } })} />
            {!under16 && <ToggleRow title="Squad activity" desc="Real friend requests and group updates inside the app." on={Boolean(s.notif.squadActivity ?? s.notif.social)} onChange={(value) => s.set({ notif: { ...s.notif, squadActivity: value, social: value } })} />}
            <DisabledFeatureRow title="Lock-screen push notifications" detail="Get reminders when 4Core is closed." action={<ComingSoonInfo title="Lock-screen push" detail="Receive training, hydration and streak reminders on your lock screen." />} />
            <DisabledFeatureRow title="Home screen widgets" detail="See your 4 Cores without opening the app." action={<ComingSoonInfo title="Home screen widgets" detail="View your daily core progress and quick-log shortcuts from your home screen." />} />
            <ToggleRow title="Quiet hours" desc={`Mute in-app scheduled messages between ${s.quietHours.start} and ${s.quietHours.end}.`} on={s.quietHours.enabled} onChange={(value) => s.set({ quietHours: { ...s.quietHours, enabled: value } })} />
          </section>}

          {view === "data" && <section style={card}><h2 style={{ ...F.bebas, margin: 0 }}>Your data</h2><p style={{ ...F.body, margin: 0, color: "var(--fc-text-muted)" }}>Export every cloud record as JSON, or permanently delete your account and all app data.</p><button className="fc-btn-secondary" disabled={busy} style={{ alignSelf: "flex-start" }} onClick={() => void exportData()}>Export my data (JSON)</button><button className="fc-btn-secondary" disabled={busy} style={{ alignSelf: "flex-start", borderColor: "var(--fc-danger)", color: "var(--fc-danger)" }} onClick={() => setSheet("delete")}>Delete my account and all my data</button></section>}
        </div>
      </div>

      <Sheet open={sheet === "delete"} onClose={() => { setSheet(null); setDeleteText(""); }} title="Delete account">
        <h2 style={{ ...F.big, fontSize: 36, margin: 0 }}>Permanently delete everything?</h2>
        <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>This deletes your account, logs, workouts, Coach chats, social links, feedback and screenshots. It cannot be undone.</p>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Type DELETE to confirm</span><input value={deleteText} onChange={(event) => setDeleteText(event.target.value)} style={{ minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><button className="fc-btn-secondary" onClick={() => setSheet(null)}>Keep my account</button><button className="fc-btn-secondary" disabled={busy || deleteText !== "DELETE"} style={{ borderColor: "var(--fc-danger)", color: "var(--fc-danger)" }} onClick={() => void deleteAccount()}>{busy ? "Deleting…" : "Delete forever"}</button></div>
      </Sheet>

      <Sheet open={sheet === "goals"} onClose={() => setSheet(null)} title="Goals and targets">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{GOALS.map((goal) => <button key={goal.id} aria-pressed={s.profile.goal === goal.id} onClick={() => setP({ goal: goal.id })} style={{ textAlign: "left", padding: 14, borderRadius: 12, border: s.profile.goal === goal.id ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: s.profile.goal === goal.id ? "var(--fc-accent-soft)" : "var(--fc-surface)", color: "var(--fc-text)" }}><div style={{ fontWeight: 700, fontSize: 16 }}>{goal.label}</div><div style={{ ...F.sub, marginTop: 4 }}>{goal.desc}</div></button>)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><label><span style={F.bebas}>Height cm</span><input inputMode="decimal" value={s.profile.heightCm} onChange={(event) => setP({ heightCm: Number(event.target.value) || 0 })} style={{ width: "100%", height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", textAlign: "center", ...F.ocr, fontSize: 16 }} /></label><label><span style={F.bebas}>Weight kg</span><input inputMode="decimal" value={s.profile.weightKg} onChange={(event) => setP({ weightKg: Number(event.target.value) || 0 })} style={{ width: "100%", height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", textAlign: "center", ...F.ocr, fontSize: 16 }} /></label></div>
        <div><span style={F.bebas}>Activity</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>{ACTIVITIES.map((activity) => <button key={activity.id} aria-pressed={s.profile.activity === activity.id} className="fc-btn-secondary" onClick={() => setP({ activity: activity.id })} style={{ minHeight: 44, height: 44, padding: "0 12px", fontSize: 14, background: s.profile.activity === activity.id ? "var(--fc-accent-soft)" : "var(--fc-surface)" }}>{activity.label}</button>)}</div></div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}><span style={F.bebas}>Training days</span><div style={{ display: "flex", alignItems: "center", gap: 10 }}><button aria-label="Fewer training days" className="fc-btn-secondary" style={{ width: 44, minHeight: 44, height: 44, padding: 0 }} onClick={() => setP({ trainingDays: Math.max(1, s.profile.trainingDays - 1) })}>-</button><span style={{ ...F.ocr, width: 24, textAlign: "center" }}>{s.profile.trainingDays}</span><button aria-label="More training days" className="fc-btn-secondary" style={{ width: 44, minHeight: 44, height: 44, padding: 0 }} onClick={() => setP({ trainingDays: Math.min(7, s.profile.trainingDays + 1) })}>+</button></div></div>
        <div><span style={F.bebas}>Diet</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>{DIETS.map((diet) => <button key={diet.id} aria-pressed={s.profile.diet === diet.id} className="fc-btn-secondary" onClick={() => setP({ diet: diet.id })} style={{ minHeight: 44, height: 44, padding: "0 12px", fontSize: 14, background: s.profile.diet === diet.id ? "var(--fc-accent-soft)" : "var(--fc-surface)" }}>{diet.label}</button>)}</div></div>
        <div style={{ background: "var(--fc-surface-2)", borderRadius: 12, padding: 16 }}><span style={F.bebas}>Training target</span><div style={{ ...F.num, fontSize: 24, marginTop: 6 }}>{trainTargets.kcal} kcal · {trainTargets.protein}g P</div></div>
        <button className="fc-btn" disabled={busy} onClick={() => void saveTargets()}>{busy ? "Saving…" : "Save targets"}</button>
      </Sheet>

      <Sheet open={sheet === "feedback"} onClose={() => setSheet(null)} title="Send feedback"><FeedbackForm onSent={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "install"} onClose={() => setSheet(null)} title="Add to home screen">
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}><section><h3 style={{ ...F.title, fontSize: 20 }}>iPhone Safari</h3><ol style={{ ...F.body, color: "var(--fc-text-muted)", paddingLeft: 22 }}><li>Open 4Core in Safari.</li><li>Tap the Share button.</li><li>Choose Add to Home Screen, then Add.</li></ol></section><section><h3 style={{ ...F.title, fontSize: 20 }}>Android Chrome</h3><ol style={{ ...F.body, color: "var(--fc-text-muted)", paddingLeft: 22 }}><li>Open 4Core in Chrome.</li><li>Tap the three-dot menu.</li><li>Choose Add to Home screen or Install app.</li></ol></section><p style={{ ...F.sub, margin: 0 }}>Your account and data will sync with the browser version.</p></div>
      </Sheet>
      <WeeklyRecapStory open={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
  );
}
