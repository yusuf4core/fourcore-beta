import { CoachAvatar } from "./Brand";
import { F } from "./ui";

export function coachCaffeine(total: number) {
  return total >= 180
    ? { dark: true, title: `A second high-stim puts you at ${total + 180}mg`, body: "The adult guideline is 400mg a day. After 14:00, caffeine can cut into sleep, which is where recovery happens." }
    : { dark: false, title: "Room for one high-stim today", body: `You're at ${total}mg. One high-stim adds 180mg and keeps you under the 400mg guideline. Earlier is better for sleep.` };
}

export function CoachLabel({ label, dark }: { icon?: string; label: string; dark?: boolean | undefined }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <CoachAvatar size={28} />
      <span style={{ ...F.bebas, color: dark ? "#ffffff" : "var(--fc-accent-text)" }}>{label}</span>
    </div>
  );
}
