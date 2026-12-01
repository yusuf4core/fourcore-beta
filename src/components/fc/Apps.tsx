import { Chip } from "./ui";
import { toast } from "sonner";
import { useDemo } from "@/lib/fc/store";

export function AppsList({ dark }: { dark?: boolean }) {
  const apps = useDemo((s) => s.apps);
  const set = useDemo((s) => s.set);
  const line = dark ? "rgba(255, 255, 255, 0.16)" : "var(--fc-border)";
  const sub = dark ? "#d8d8d8" : "var(--fc-text-muted)";
  const connected = <Chip color="#5802ae" dark={dark}>Connected</Chip>;
  const row = (name: string, desc: string, right: React.ReactNode) => (
    <div key={name} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderTop: `1px solid ${line}`, minHeight: 72 }}>
      <div style={{ flex: "1 1 0%", minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ fontWeight: 600, fontSize: 16 }}>{name}</div>
        <div style={{ fontSize: 14, color: sub, lineHeight: 1.45 }}>{desc}</div>
      </div>
      {right}
    </div>
  );
  const connect = (key: "apple" | "strava") => (
    <button
      onClick={() => {
        set({ apps: { ...apps, [key]: true } });
        toast.success(`${key === "apple" ? "Apple Health" : "Strava"} connected`);
      }}
      style={{ minHeight: 48, padding: "0 16px", borderRadius: 10, border: `1px solid ${dark ? "#ffffff" : "var(--fc-border-strong)"}`, background: "transparent", color: dark ? "#ffffff" : "var(--fc-text)", fontWeight: 600, fontSize: 14 }}
    >
      Connect
    </button>
  );
  return (
    <div>
      {row("Apple Health", "Workouts, activity, energy", apps.apple ? connected : connect("apple"))}
      {row("Strava", "Activity feed, session detail", apps.strava ? connected : connect("strava"))}
      {row("Garmin Connect", "Activity, recovery, sleep", <Chip color={sub} dark={dark}>Coming soon</Chip>)}
    </div>
  );
}
