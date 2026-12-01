import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppsList } from "@/components/fc/Apps";
import { HelpSection } from "@/components/fc/Help";
import { useNotifBuildState } from "@/components/fc/NotificationCenter";
import { WeeklyRecapStory } from "@/components/fc/WeeklyRecapStory";
import { Chip, EmptyState, F, PageHeader, Sheet, ToggleRow, body, card } from "@/components/fc/ui";
import { deliverFile } from "@/lib/fc/download";
import { EQUIPMENT_TYPES } from "@/lib/fc/exercises";
import { ACTIVITIES, DIETS, GOALS, activityLabel, computeTargets, dietLabel, goalLabel } from "@/lib/fc/goals";
import { pageHead } from "@/lib/fc/head";
import { NOTIF_TYPE_LABELS, buildNotification, requestWebNotificationPermission, type NotifType } from "@/lib/fc/notifications";
import { initialData, isUnder16, useDemo, userAge } from "@/lib/fc/store";
import type { AppearanceMode } from "@/lib/fc/theme";

type ProfileView = "account" | "settings" | "privacy" | "goals" | "apps" | "notifications" | "help" | "data" | "demo";
const VIEWS: ProfileView[] = ["account", "settings", "privacy", "goals", "apps", "notifications", "help", "data", "demo"];

export const Route = createFileRoute("/_app/profile")({
  validateSearch: (search): { view?: ProfileView } => {
    const candidate = typeof search["view"] === "string" ? search["view"] : "";
    return VIEWS.includes(candidate as ProfileView) ? { view: candidate as ProfileView } : {};
  },
  head: pageHead("Profile", "Your account, targets, apps, notifications, data choices and demo controls."),
  component: Profile,
});

const VIEW_COPY: Record<ProfileView, { title: string; desc: string }> = {
  account: { title: "Account", desc: "Sign-in, age check and consents" },
  settings: { title: "Settings", desc: "Appearance, simple mode and training time" },
  privacy: { title: "Privacy", desc: "Profile visibility, leagues and sharing" },
  goals: { title: "Goals", desc: "Body stats, diet and daily targets" },
  apps: { title: "Apps", desc: "Apple Health, Strava and Garmin" },
  notifications: { title: "Notifications", desc: "Reminders, offers and quiet hours" },
  help: { title: "Help", desc: "How 4Core works and plain-English terms" },
  data: { title: "Your data", desc: "Export or delete your local data" },
  demo: { title: "Demo controls", desc: "Test notifications and reset the demo" },
};

function Profile() {
  const s = useDemo();
  const nav = useNavigate();
  const search = Route.useSearch();
  const notifState = useNotifBuildState();
  const [view, setView] = useState<ProfileView | null>(search.view ?? null);
  const [sheet, setSheet] = useState<"delete" | "goals" | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [primerOpen, setPrimerOpen] = useState(false);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | "unsupported">("default");
  const under16 = isUnder16(s.dob);
  const age = userAge(s.dob);
  const trainTargets = computeTargets(s.profile, age, true);
  const restTargets = computeTargets(s.profile, age, false);
  const setP = (patch: Partial<typeof s.profile>) => s.set({ profile: { ...s.profile, ...patch } });
  const dob = s.dob ? `${s.dob.d.padStart(2, "0")}/${s.dob.m.padStart(2, "0")}/${s.dob.y}` : "Not set";

  useEffect(() => {
    if (search.view) setView(search.view);
  }, [search.view]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") setView("demo");
    setPushPerm("Notification" in window ? Notification.permission : "unsupported");
  }, []);

  const setConsent = (key: keyof typeof s.consents) => (value: boolean) => {
    if (key === "marketing" && !value) {
      s.set({ consents: { ...s.consents, marketing: false }, notif: { ...s.notif, offers: false } });
      return;
    }
    s.set({ consents: { ...s.consents, [key]: value } });
  };
  const setNotification = (key: keyof typeof s.notif) => (value: boolean) => s.set({ notif: { ...s.notif, [key]: value } });
  const toggleNotifWithPrimer = (patch: Partial<typeof s.notif>, turningOn: boolean) => {
    s.set({ notif: { ...s.notif, ...patch } });
    if (turningOn && pushPerm === "default") {
      setPrimerOpen(true);
    }
  };

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: { name: s.name, email: s.email, dob: s.dob },
      profile: s.profile,
      points: s.points,
      xp: s.xp,
      streakDays: s.streakDays,
      restDaysLogged: s.restDaysLogged,
      claimedRewards: s.claimed,
      consents: s.consents,
      notifications: s.notif,
      quietHours: s.quietHours,
      foodAndCanLog: s.log,
      waterMl: s.waterMl,
      workoutLog: s.workoutLog,
      redeemedOffers: s.redeemedOffers,
    };
    void deliverFile(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }), "4core-my-data.json");
    toast.success("Data export downloaded");
  };

  const triggerNotification = (type: NotifType) => {
    s.pushNotification(buildNotification(type, notifState), { force: true });
    toast.success("Test notification sent");
  };

  const backButton = null;
  const title = view ? VIEW_COPY[view].title : "Profile";

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title={title} onBack={view ? () => setView(null) : undefined} backLabel="Profile" />
      <div style={body}>
        <div key={view ?? "main"} className="fc-seg-panel" style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column" }}>
          {!view && (
            <>
              <section style={{ ...card, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                  <div style={{ width: 56, height: 56, flexShrink: 0, borderRadius: 999, background: "#5802ae", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", ...F.num, fontSize: 20 }}>{s.name.split(" ").map((word) => word[0]).join("")}</div>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}>{s.name}</h2>
                    <div style={{ ...F.sub, overflowWrap: "anywhere", marginTop: 4 }}>{s.email}</div>
                  </div>
                </div>
                <button type="button" className="fc-btn-secondary" style={{ height: 44, minHeight: 44, padding: "0 14px", fontSize: 14 }} onClick={() => setRecapOpen(true)}>
                  Weekly recap
                </button>
              </section>
              <section style={{ ...card, padding: 0, gap: 0, overflow: "hidden" }} aria-label="Profile settings">
                {VIEWS.map((item) => (
                  <button key={item} className="fc-row-btn" onClick={() => setView(item)} style={{ borderTop: item === "account" ? 0 : "1px solid var(--fc-border)", minHeight: 76 }}>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 700, fontSize: 16 }}>{VIEW_COPY[item].title}</span>
                      <span style={{ ...F.sub, display: "block", marginTop: 4 }}>{VIEW_COPY[item].desc}</span>
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      {item === "goals" && !s.profilePersonalised && <Chip color="#5802ae">Set up</Chip>}
                      <span aria-hidden style={{ fontSize: 22, color: "var(--fc-text-muted)" }}>›</span>
                    </span>
                  </button>
                ))}
              </section>
            </>
          )}

          {view === "help" && (
            <>
              {backButton}
              <HelpSection />
            </>
          )}

          {view === "settings" && (
            <>
              {backButton}
              <section style={card}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Appearance</h2>
                <p style={{ ...F.sub, margin: 0 }}>Choose light, dark, or match your device setting.</p>
                <div className="fc-seg-track" role="radiogroup" aria-label="Appearance">
                  {(
                    [
                      ["light", "Light"],
                      ["dark", "Dark"],
                      ["system", "Match device"],
                    ] as ReadonlyArray<[AppearanceMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={s.appearance === mode}
                      aria-selected={s.appearance === mode}
                      className="fc-seg-btn"
                      onClick={() => {
                        s.setAppearance(mode);
                        toast.success(`Appearance set to ${label}`);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
              <section style={{ ...card, marginTop: 16 }}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Display level</h2>
                <ToggleRow
                  title="Advanced stats"
                  desc="Show technical training terms like RPE, 1RM, tempo, deload and volume. Off by default for plain-English labels."
                  on={s.advancedStats}
                  onChange={(value) => {
                    s.set({ advancedStats: value });
                    toast.success(value ? "Advanced stats on" : "Simple mode on");
                  }}
                />
              </section>
              <section style={{ ...card, marginTop: 16 }}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Equipment I have</h2>
                <p style={{ ...F.sub, margin: 0 }}>Used to filter the exercise library and prioritise smart swaps.</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {EQUIPMENT_TYPES.map((eq) => {
                    const active = (s.equipmentOwned ?? []).includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => s.toggleEquipment(eq.id)}
                        style={{
                          minHeight: 44,
                          padding: "0 14px",
                          borderRadius: 999,
                          border: active ? "1px solid #5802ae" : "1px solid var(--fc-border-strong)",
                          background: active ? "#5802ae" : "var(--fc-surface)",
                          color: active ? "#ffffff" : "var(--fc-text)",
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        {eq.label}
                      </button>
                    );
                  })}
                </div>
              </section>
              <section style={{ ...card, marginTop: 16 }}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Usual training time</h2>
                <p style={{ ...F.sub, margin: 0 }}>Used as the default session time in Train and 4Core Coach.</p>
                <label style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 220 }}>
                  <span style={F.bebas}>Default session time</span>
                  <input
                    type="time"
                    aria-label="Usual training time"
                    value={s.usualTrainingTime}
                    onChange={(event) => {
                      s.set({ usualTrainingTime: event.target.value });
                      toast.success(`Usual training time set to ${event.target.value}`);
                    }}
                    style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", ...F.ocr, fontSize: 16 }}
                  />
                </label>
              </section>
            </>
          )}

          {view === "account" && (
            <>
              {backButton}
              <section style={card}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Account</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
                  <div><span style={F.bebas}>Name</span><div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>{s.name}</div></div>
                  <div><span style={F.bebas}>Date of birth</span><div style={{ ...F.ocr, marginTop: 4 }}>{dob}</div></div>
                  <div><span style={F.bebas}>Age tier</span><div style={{ marginTop: 4 }}><Chip color={under16 ? "#ef6003" : "#5802ae"}>{under16 ? "Under 16 · non-stim" : `${age} yrs · full range`}</Chip></div></div>
                </div>
                <ToggleRow title="Health data consent" desc="Use your nutrition and training data for targets and coaching." on={s.consents.health} onChange={setConsent("health")} />
                <ToggleRow title="Marketing and offers" desc="Receive member drops and personalised offers by push." on={s.consents.marketing} onChange={setConsent("marketing")} />
                <ToggleRow title="Location" desc="Find nearby stockists and clinics." on={s.consents.location} onChange={setConsent("location")} />
              </section>
            </>
          )}

          {view === "privacy" && (
            <>
              {backButton}
              <section style={card}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Profile visibility</h2>
                <p style={{ ...F.sub, margin: 0 }}>Choose who can see your Squad profile.</p>
                <div className="fc-seg-track" role="radiogroup" aria-label="Profile visibility">
                  {(
                    [
                      ["public", "Public"],
                      ["friends", "Friends"],
                      ["private", "Private"],
                    ] as const
                  ).map(([vis, label]) => (
                    <button
                      key={vis}
                      type="button"
                      role="radio"
                      aria-checked={s.game.privacy.visibility === vis}
                      aria-selected={s.game.privacy.visibility === vis}
                      className="fc-seg-btn"
                      onClick={() => {
                        s.setPrivacy({ visibility: vis });
                        toast.success(`Profile visibility set to ${label}`);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <ToggleRow
                  title="Weekly leagues"
                  desc="Join weekly 30-person leagues ranked by weekly XP."
                  on={s.game.privacy.leagues}
                  onChange={(value) => s.setPrivacy({ leagues: value })}
                />
                <ToggleRow
                  title="Share workouts"
                  desc="Show finished sessions to your squad."
                  on={s.game.privacy.shareWorkouts}
                  onChange={(value) => s.setPrivacy({ shareWorkouts: value })}
                />
                <ToggleRow
                  title="Share personal records"
                  desc="Show new lifting PRs to your squad."
                  on={s.game.privacy.sharePrs}
                  onChange={(value) => s.setPrivacy({ sharePrs: value })}
                />
                <ToggleRow
                  title="Share streak"
                  desc="Show your current streak length."
                  on={s.game.privacy.shareStreak}
                  onChange={(value) => s.setPrivacy({ shareStreak: value })}
                />
                <ToggleRow
                  title="Share level"
                  desc="Show your level and title on Squad."
                  on={s.game.privacy.shareLevel}
                  onChange={(value) => s.setPrivacy({ shareLevel: value })}
                />
                <div style={{ padding: 12, borderRadius: 10, background: "var(--fc-surface-2)", ...F.sub, color: "var(--fc-text)" }}>
                  Food and body data are never shared.
                </div>
              </section>
            </>
          )}

          {view === "goals" && (
            <>
              {backButton}
              {!s.profilePersonalised && <div style={{ marginBottom: 16 }}><EmptyState title="Starter targets active" message="Add your body stats, training days and diet to make your targets personal." action={<button className="fc-btn" onClick={() => setSheet("goals")}>Personalise targets</button>} /></div>}
              <section style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><h2 style={{ ...F.bebas, margin: 0 }}>Your goal</h2><Chip color="#5802ae">{goalLabel(s.profile.goal)}</Chip></div>
                <p style={{ ...F.body, margin: 0 }}>{s.profile.sex === "male" ? "Male" : "Female"} · {s.profile.heightCm}cm · {s.profile.weightKg}kg</p>
                <div style={F.sub}>{s.profile.trainingDays} training days · {dietLabel(s.profile.diet)} · {activityLabel(s.profile.activity)}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  {[{ label: "Training day", target: trainTargets }, { label: "Rest day", target: restTargets }].map(({ label, target }) => <div key={label} style={{ border: "1px solid var(--fc-border)", borderRadius: 12, padding: 16 }}><div style={F.bebas}>{label}</div><div style={{ ...F.num, fontSize: 28, marginTop: 6 }}>{target.kcal} kcal</div><div style={{ ...F.sub, marginTop: 4 }}>{target.protein}g P · {target.carbs}g C · {target.fat}g F</div></div>)}
                </div>
                <button className="fc-btn" style={{ alignSelf: "flex-start" }} onClick={() => setSheet("goals")}>Edit goals</button>
              </section>
            </>
          )}

          {view === "apps" && (
            <>
              {backButton}
              <section style={{ ...card, padding: "8px 16px", gap: 0 }}>
                <h2 style={{ ...F.bebas, margin: 0, padding: "12px 0 4px" }}>Connected apps</h2>
                <p style={F.sub}>Synced cardio appears in Training history. Readiness uses your demo wearable values.</p>
                <AppsList />
              </section>
            </>
          )}

          {view === "notifications" && (
            <>
              {backButton}
              <section style={{ ...card, padding: "8px 16px", gap: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0 4px" }}><h2 style={{ ...F.bebas, margin: 0 }}>Notifications</h2><Chip color={pushPerm === "granted" ? "#5802ae" : "#4a4a4a"}>{pushPerm === "granted" ? "Push on" : pushPerm === "unsupported" ? "In-app only" : "In-app"}</Chip></div>
                <ToggleRow
                  title="Morning digest"
                  desc="One short morning message with your session and water goal."
                  on={s.notif.morningDigest !== false}
                  onChange={(value) => toggleNotifWithPrimer({ morningDigest: value, coach: value }, value)}
                />
                {s.notif.morningDigest !== false && (
                  <div style={{ padding: "0 0 14px" }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 200 }}>
                      <span style={F.bebas}>Digest time</span>
                      <input
                        type="time"
                        aria-label="Morning digest time"
                        value={s.notif.morningDigestTime ?? "08:00"}
                        onChange={(event) => s.set({ notif: { ...s.notif, morningDigestTime: event.target.value } })}
                        style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 10px", ...F.ocr }}
                      />
                    </label>
                  </div>
                )}
                <ToggleRow
                  title="Session reminders"
                  desc="Pre-session fuel window and training start nudges."
                  on={s.notif.sessionReminders !== false}
                  onChange={(value) => toggleNotifWithPrimer({ sessionReminders: value, training: value, fuel: value }, value)}
                />
                <ToggleRow
                  title="Streak at risk (evening)"
                  desc="A gentle evening nudge if you have not logged yet."
                  on={s.notif.streakAtRisk !== false}
                  onChange={(value) => toggleNotifWithPrimer({ streakAtRisk: value }, value)}
                />
                {!under16 && (
                  <ToggleRow
                    title="Squad activity"
                    desc="Friend requests, challenges, train together and crew streaks."
                    on={Boolean(s.notif.squadActivity ?? s.notif.social)}
                    onChange={(value) => toggleNotifWithPrimer({ squadActivity: value, social: value }, value)}
                  />
                )}
                {!under16 && (
                  <ToggleRow
                    title="Offers"
                    desc={s.consents.marketing ? "Member drops and partner perks. Max 3 a week." : "Off by default. Turn on to receive member drops and offers."}
                    on={s.consents.marketing && s.notif.offers}
                    onChange={(value) => {
                      if (value && !s.consents.marketing) {
                        s.set({ consents: { ...s.consents, marketing: true }, notif: { ...s.notif, offers: true } });
                        if (pushPerm === "default") setPrimerOpen(true);
                      } else {
                        toggleNotifWithPrimer({ offers: value }, value);
                      }
                    }}
                  />
                )}
                <ToggleRow title="Quiet hours" desc={`Mute scheduled pushes between ${s.quietHours.start} and ${s.quietHours.end}.`} on={s.quietHours.enabled} onChange={(value) => s.set({ quietHours: { ...s.quietHours, enabled: value } })} />
                {s.quietHours.enabled && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "12px 0 16px" }}>{([{ label: "From", key: "start" as const }, { label: "Until", key: "end" as const }]).map((field) => <label key={field.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={F.bebas}>{field.label}</span><input type="time" value={s.quietHours[field.key]} onChange={(event) => s.set({ quietHours: { ...s.quietHours, [field.key]: event.target.value } })} style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 10px", ...F.ocr }} /></label>)}</div>}
              </section>
            </>
          )}

          {view === "data" && (
            <>
              {backButton}
              <section style={card}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Your data</h2>
                <p style={{ ...F.body, margin: 0, color: "var(--fc-text-muted)" }}>Your food, body and training data stays on this device in the demo. Export a copy or wipe it all.</p>
                <button className="fc-btn-secondary" style={{ alignSelf: "flex-start" }} onClick={exportData}>Export data (JSON)</button>
                <button className="fc-btn-secondary" style={{ alignSelf: "flex-start", borderColor: "var(--fc-danger)", color: "var(--fc-danger)" }} onClick={() => setSheet("delete")}>Delete all data</button>
              </section>
            </>
          )}

          {view === "demo" && (
            <>
              {backButton}
              <section style={{ ...card, border: "1px dashed var(--fc-border-strong)" }}>
                <h2 style={{ ...F.bebas, margin: 0 }}>Test notifications</h2>
                <p style={F.sub}>Trigger any simulated push instantly.</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 8 }}>{NOTIF_TYPE_LABELS.map((item) => <button key={item.type} className="fc-btn-secondary" style={{ minHeight: 48, height: "auto", padding: 12, fontSize: 14, textAlign: "left" }} onClick={() => triggerNotification(item.type)}>{item.label}</button>)}</div>
                <ToggleRow title="Demo: offline" desc="Scans queue and award 0 pts until you are back online." on={s.offline} onChange={(value) => s.set({ offline: value })} />
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button className="fc-btn-secondary" onClick={() => setRecapOpen(true)}>Open weekly recap</button>
                  <button className="fc-btn-secondary" onClick={() => { s.closeAllCores(); nav({ to: "/today" }); }}>Close all 4 Cores</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoAdvanceDay(); toast.success("Advanced to next day"); nav({ to: "/today" }); }}>Advance a day</button>
                  <button className="fc-btn-secondary" onClick={() => { const outcome = s.demoMissDay(); toast.success(outcome === "frozen" ? "Missed day covered by freeze" : "Missed day logged · repair open"); nav({ to: "/streak" }); }}>Miss a day</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoJumpSunday(); nav({ to: "/squad" }); }}>Jump to Sunday 20:00</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoGrantXp(500); }}>Grant 500 XP</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoReach30DayStreak(); toast.success("30-day streak milestone unlocked"); nav({ to: "/streak" }); }}>Reach 30-day streak</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoReceiveFriendRequest(); toast.success("Incoming friend request received"); nav({ to: "/squad" }); }}>Receive a friend request</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoFriendPostsPr(); toast.success("Friend posted a PR"); nav({ to: "/squad" }); }}>Friend posts a PR</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoFinishLiveDuel(); toast.success("Live duel finished"); nav({ to: "/squad" }); }}>Finish the live duel</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoFriendAcceptsTrainTogether(); toast.success("Train together completed (+20 XP)"); nav({ to: "/squad" }); }}>Friend accepts Train together</button>
                  <button className="fc-btn-secondary" onClick={() => { s.demoCrewHitsStreakDay(); toast.success("Crew streak day hit"); nav({ to: "/squad" }); }}>Crew hits streak day</button>
                  <button className="fc-btn-secondary" onClick={() => { s.resetGameState(); toast.success("Game state reset"); }}>Reset game state</button>
                  <button className="fc-btn-secondary" onClick={() => { s.set({ onboarded: false, onboardStep: 0 }); nav({ to: "/onboarding" }); }}>Replay onboarding</button>
                  <button className="fc-btn" onClick={() => { s.set({ ...initialData(), appearance: s.appearance, onboarded: true, dob: { d: "14", m: "03", y: "1994" }, profilePersonalised: true }); toast.success("Demo reset"); nav({ to: "/today" }); }}>Reset demo</button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      <Sheet open={sheet === "delete"} onClose={() => setSheet(null)} title="Delete all data">
        <h2 style={{ ...F.big, fontSize: 36, margin: 0 }}>Delete all data?</h2>
        <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>Your {s.points} points, food log, workouts, coach chats and claimed rewards will be wiped from this device.</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}><button className="fc-btn-secondary" onClick={() => setSheet(null)}>Keep it</button><button className="fc-btn-secondary" style={{ borderColor: "var(--fc-danger)", color: "var(--fc-danger)" }} onClick={() => { s.deleteAllData(); nav({ to: "/onboarding" }); }}>Delete all</button></div>
      </Sheet>

      <Sheet open={sheet === "goals"} onClose={() => setSheet(null)} title="Goals and targets">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{GOALS.map((goal) => <button key={goal.id} aria-pressed={s.profile.goal === goal.id} onClick={() => setP({ goal: goal.id })} style={{ textAlign: "left", padding: 14, borderRadius: 12, border: s.profile.goal === goal.id ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: s.profile.goal === goal.id ? "var(--fc-accent-soft)" : "var(--fc-surface)", color: "var(--fc-text)" }}><div style={{ fontWeight: 700, fontSize: 16 }}>{goal.label}</div><div style={{ ...F.sub, marginTop: 4 }}>{goal.desc}</div></button>)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <div><span style={F.bebas}>Sex</span><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginTop: 6 }}>{(["male", "female"] as const).map((sex) => <button key={sex} aria-pressed={s.profile.sex === sex} onClick={() => setP({ sex })} style={{ minHeight: 44, borderRadius: 10, border: s.profile.sex === sex ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: s.profile.sex === sex ? "var(--fc-accent-soft)" : "var(--fc-surface)", color: "var(--fc-text)", fontWeight: 600, fontSize: 14 }}>{sex === "male" ? "M" : "F"}</button>)}</div></div>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={F.bebas}>Height cm</span><input inputMode="numeric" value={s.profile.heightCm} onChange={(event) => setP({ heightCm: Number(event.target.value.replace(/\D/g, "")) || 0 })} style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", textAlign: "center", ...F.ocr, fontSize: 16 }} /></label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={F.bebas}>Weight kg</span><input inputMode="numeric" value={s.profile.weightKg} onChange={(event) => setP({ weightKg: Number(event.target.value.replace(/\D/g, "")) || 0 })} style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", textAlign: "center", ...F.ocr, fontSize: 16 }} /></label>
        </div>
        <div><span style={F.bebas}>Activity</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>{ACTIVITIES.map((activity) => <button key={activity.id} aria-pressed={s.profile.activity === activity.id} className="fc-btn-secondary" onClick={() => setP({ activity: activity.id })} style={{ minHeight: 44, height: 44, padding: "0 12px", fontSize: 14, borderColor: s.profile.activity === activity.id ? "var(--fc-accent-text)" : undefined, background: s.profile.activity === activity.id ? "var(--fc-accent-soft)" : "var(--fc-surface)" }}>{activity.label}</button>)}</div></div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}><span style={F.bebas}>Training days</span><div style={{ display: "flex", alignItems: "center", gap: 10 }}><button aria-label="Fewer training days" className="fc-btn-secondary" style={{ width: 44, minHeight: 44, height: 44, padding: 0 }} onClick={() => setP({ trainingDays: Math.max(1, s.profile.trainingDays - 1) })}>-</button><span style={{ ...F.ocr, width: 24, textAlign: "center" }}>{s.profile.trainingDays}</span><button aria-label="More training days" className="fc-btn-secondary" style={{ width: 44, minHeight: 44, height: 44, padding: 0 }} onClick={() => setP({ trainingDays: Math.min(7, s.profile.trainingDays + 1) })}>+</button></div></div>
        <div><span style={F.bebas}>Diet</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>{DIETS.map((diet) => <button key={diet.id} aria-pressed={s.profile.diet === diet.id} className="fc-btn-secondary" onClick={() => setP({ diet: diet.id })} style={{ minHeight: 44, height: 44, padding: "0 12px", fontSize: 14, borderColor: s.profile.diet === diet.id ? "var(--fc-accent-text)" : undefined, background: s.profile.diet === diet.id ? "var(--fc-accent-soft)" : "var(--fc-surface)" }}>{diet.label}</button>)}</div></div>
        <div style={{ background: "var(--fc-surface-2)", borderRadius: 12, padding: 16 }}><span style={F.bebas}>Training target</span><div style={{ ...F.num, fontSize: 24, marginTop: 6 }}>{trainTargets.kcal} kcal · {trainTargets.protein}g P</div></div>
        <button className="fc-btn" onClick={() => { s.set({ profilePersonalised: true }); setSheet(null); toast.success("Targets personalised"); }}>Save targets</button>
      </Sheet>

      <Sheet open={primerOpen} onClose={() => setPrimerOpen(false)} title="Allow browser notifications?">
        <p style={{ ...F.body, margin: 0, color: "var(--fc-text-muted)" }}>
          We only send the reminders you turned on, and never during your quiet hours ({s.quietHours.start} to {s.quietHours.end}).
        </p>
        <button
          type="button"
          className="fc-btn"
          onClick={async () => {
            setPrimerOpen(false);
            const result = await requestWebNotificationPermission();
            setPushPerm(result);
            toast.success(result === "granted" ? "Notifications enabled" : "In-app notifications stay on");
          }}
        >
          Allow notifications
        </button>
        <button type="button" className="fc-btn-secondary" onClick={() => setPrimerOpen(false)}>
          Keep in-app only
        </button>
      </Sheet>

      <WeeklyRecapStory open={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
  );
}
