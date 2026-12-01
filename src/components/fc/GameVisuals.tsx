import { BadgeIcon, LeagueIcon } from "./icons";
import type { LeagueTier } from "@/lib/fc/game";
import { F } from "./ui";

export function HexBadge({
  earned,
  size = 56,
  label,
}: {
  earned: boolean;
  size?: number;
  label?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      style={{ position: "relative", width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <polygon
          points="32,4 56,18 56,46 32,60 8,46 8,18"
          fill={earned ? "#5802ae" : "transparent"}
          stroke={earned ? "#9b5cff" : "var(--fc-border-strong)"}
          strokeWidth={earned ? 2.5 : 2}
          strokeLinejoin="round"
        />
      </svg>
      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <BadgeIcon size={Math.round(size * 0.46)} color={earned ? "#ffffff" : "var(--fc-text-muted)"} style={{ opacity: earned ? 1 : 0.35 }} />
      </span>
    </span>
  );
}

export function QuestHexTick({ done, size = 18 }: { done: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0 }}>
      <polygon
        points="12,2 21,7 21,17 12,22 3,17 3,7"
        fill={done ? "#5802ae" : "transparent"}
        stroke={done ? "#5802ae" : "var(--fc-border-strong)"}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {done && (
        <path
          d="M8.5 12.2l2.3 2.3 4.8-5"
          fill="none"
          stroke="#ffffff"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

const TIER_STYLES: Record<LeagueTier, { bg: string; border: string; fg: string; sub: string }> = {
  Bronze: {
    bg: "linear-gradient(135deg, #6e4226 0%, #a5693d 52%, #59321b 100%)",
    border: "rgba(255,214,179,0.45)",
    fg: "#ffffff",
    sub: "#f5decb",
  },
  Silver: {
    bg: "linear-gradient(135deg, #525760 0%, #8f96a3 52%, #444952 100%)",
    border: "rgba(255,255,255,0.45)",
    fg: "#ffffff",
    sub: "#e6e8ec",
  },
  Gold: {
    bg: "linear-gradient(135deg, #7d5c0b 0%, #c89d28 52%, #6b4e08 100%)",
    border: "rgba(255,236,168,0.5)",
    fg: "#ffffff",
    sub: "#fbf0cb",
  },
  Platinum: {
    bg: "linear-gradient(135deg, #3e5561 0%, #7d9aa8 52%, #2f424d 100%)",
    border: "rgba(220,242,252,0.5)",
    fg: "#ffffff",
    sub: "#e1eff5",
  },
  Diamond: {
    bg: "linear-gradient(135deg, rgba(18,32,48,0.94) 0%, rgba(56,112,156,0.88) 48%, rgba(22,40,62,0.96) 100%)",
    border: "rgba(186,230,255,0.65)",
    fg: "#ffffff",
    sub: "#d6f0ff",
  },
  Core: {
    bg: "linear-gradient(135deg, #210045 0%, #5802ae 52%, #2b0059 100%)",
    border: "rgba(216,184,255,0.65)",
    fg: "#ffffff",
    sub: "#e9d8ff",
  },
};

export function LeagueTierBadge({ tier, size = 44 }: { tier: LeagueTier; size?: number }) {
  const st = TIER_STYLES[tier];
  return (
    <span
      aria-label={`${tier} league`}
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        background: st.bg,
        border: `1px solid ${st.border}`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        boxShadow: tier === "Diamond" || tier === "Core" ? "inset 0 1px 0 rgba(255,255,255,0.35)" : undefined,
      }}
    >
      <LeagueIcon size={Math.round(size * 0.54)} color={st.fg} />
    </span>
  );
}

export function leagueHeaderStyle(tier: LeagueTier) {
  return TIER_STYLES[tier];
}

export function IntroCard({
  title,
  body: text,
  onDismiss,
}: {
  title: string;
  body: string;
  onDismiss: () => void;
}) {
  return (
    <section
      style={{
        background: "var(--fc-accent-soft)",
        border: "1px solid var(--fc-accent-text)",
        borderRadius: 14,
        padding: 16,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        <div style={{ ...F.label, color: "var(--fc-accent-text)" }}>{title}</div>
        <div style={{ ...F.sub, color: "var(--fc-text)", marginTop: 4 }}>{text}</div>
      </div>
      <button type="button" className="fc-btn-secondary" style={{ height: 48, padding: "0 16px" }} onClick={onDismiss}>
        Got it
      </button>
    </section>
  );
}