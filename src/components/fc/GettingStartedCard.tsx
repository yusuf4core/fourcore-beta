import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  BellIcon,
  CheckIcon,
  CloseIcon,
  FriendsIcon,
  HeartRateIcon,
  HydrationIcon,
  SettingsIcon,
  XpIcon,
} from "./icons";
import { F, Sheet, card } from "./ui";
import { ComingSoonInfo } from "./ComingSoon";
import { buildGettingStartedItems, type GettingStartedItem, type GettingStartedItemId } from "@/lib/fc/onboarding";
import { useDemo, userAge } from "@/lib/fc/store";
import { loadRealSocial } from "@/lib/fc/social-cloud";
import { useAuth } from "@/lib/fc/auth-store";

function PrimerIcon({ id }: { id: GettingStartedItemId }) {
  const color = "var(--fc-accent-text)";
  if (id === "first-drink") return <HydrationIcon size={28} color={color} />;
  if (id === "connect-health") return <HeartRateIcon size={28} color={color} />;
  if (id === "reminders") return <BellIcon size={28} color={color} />;
  if (id === "find-friends") return <FriendsIcon size={28} color={color} />;
  if (id === "body-stats") return <SettingsIcon size={28} color={color} />;
  return <XpIcon size={28} color={color} />;
}

export function GettingStartedCard() {
  const s = useDemo();
  const userId = useAuth((state) => state.user?.id);
  const nav = useNavigate();
  const [primer, setPrimer] = useState<GettingStartedItem | null>(null);

  useEffect(() => {
    if (!userId) return;
    void loadRealSocial(userId).then((data) => useDemo.setState({ social: data.social })).catch(() => undefined);
  }, [userId]);

  if (s.gettingStartedDismissed) return null;

  const age = userAge(s.dob);
  const hasLoggedWater = Object.values(s.waterMl).some((amount) => amount > 0);
  const items = buildGettingStartedItems({
    age,
    waterMlToday: hasLoggedWater ? 1 : 0,
    hasConnectedApp: s.apps.apple || s.apps.strava,
    remindersEnabled: s.notif.training,
    hasFriendsOrCrew: s.social.friends.length > 0 || s.social.crews.length > 0,
    profilePersonalised: s.profilePersonalised,
    hasAskedCoach: s.coachMessages.some((m) => m.role === "user") || s.coachHistory.length > 0,
  });

  const doneCount = items.filter((i) => i.done).length;
  if (doneCount >= items.length) return null;

  const handlePrimerAction = (item: GettingStartedItem) => {
    setPrimer(null);
    if (item.id === "first-drink") {
      s.addWater(250);
      toast.success("250 ml water logged");
      return;
    }
    if (item.id === "connect-health") {
      return;
    }
    if (item.id === "reminders") {
      s.set({ notif: { ...s.notif, training: true } });
      toast.success("Session reminders turned on");
      return;
    }
    if (item.id === "find-friends") {
      s.setTabState("/squad", { segment: "friends" });
      void nav({ to: "/squad" });
      return;
    }
    if (item.id === "body-stats") {
      void nav({ to: "/profile", search: { view: "goals" } });
      return;
    }
    void nav({ to: "/coach" });
  };

  return (
    <>
      <section className="fc-today-greeting" style={{ ...card, gap: 10 }} aria-labelledby="gs-title">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <h2 id="gs-title" style={{ ...F.title, fontSize: 18, margin: 0 }}>Getting started</h2>
            <span style={{ ...F.data, fontWeight: 700, color: "var(--fc-accent-text)" }}>
              {doneCount} of {items.length}
            </span>
          </div>
          <button
            type="button"
            aria-label="Dismiss getting started"
            onClick={() => s.dismissGettingStarted()}
            style={{ width: 44, height: 44, minHeight: 44, marginRight: -10, border: 0, background: "transparent", color: "var(--fc-text-muted)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="fc-row-btn"
              style={{ minHeight: 48, padding: "8px 6px", borderRadius: 10 }}
              onClick={() => (item.done ? undefined : setPrimer(item))}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: item.done ? "#5802ae" : "transparent",
                    border: item.done ? "2px solid #5802ae" : "2px solid var(--fc-border-strong)",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.done && <CheckIcon size={13} color="#ffffff" />}
                </span>
                <span style={{ fontSize: 15, fontWeight: item.done ? 500 : 600, color: item.done ? "var(--fc-text-muted)" : "var(--fc-text)", textDecoration: item.done ? "line-through" : "none" }}>
                  {item.label}
                </span>
              </span>
              {!item.done && <span aria-hidden style={{ color: "var(--fc-text-muted)", fontSize: 18 }}>›</span>}
            </button>
          ))}
        </div>
      </section>

      <Sheet open={Boolean(primer)} onClose={() => setPrimer(null)} title={primer?.label ?? ""}>
        {primer && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 16, paddingTop: 6 }}>
            <span style={{ width: 56, height: 56, borderRadius: 16, background: "var(--fc-accent-soft)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
              <PrimerIcon id={primer.id} />
            </span>
            <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0, maxWidth: 340 }}>
              {primer.why}
            </p>
            {primer.id === "connect-health" ? <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><button type="button" className="fc-btn" disabled>Coming soon</button><ComingSoonInfo title="Health and wearable connections" detail="Read activity, sleep and recovery from Apple Health, Health Connect, Garmin, Strava and other wearables." /></div> : <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={() => handlePrimerAction(primer)}>{primer.cta}</button>}
            <button
              type="button"
              onClick={() => setPrimer(null)}
              style={{ border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, minHeight: 48 }}
            >
              Not now
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}