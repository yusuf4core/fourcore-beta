import type { CSSProperties, ReactNode } from "react";
import { FourMark } from "../Brand";
import { HexRing } from "../HexCores";
import { StreakIcon } from "../icons";
import type { CoreDatum } from "@/lib/fc/cores";
import type { WorkoutEntry } from "@/lib/fc/programmes";
import { MUSCLE_GROUPS } from "@/lib/fc/exercises";
import { RADAR_GROUPS, comparisonFor, muscleScores, routeToSvgPath, summaryLines, type ComparisonIllustration, type ShareStats } from "@/lib/fc/share";

export type CardBg = "brand" | "light" | "transparent";
export type CardSize = { w: number; h: number };
export const STORY: CardSize = { w: 1080, h: 1920 };
export const POST: CardSize = { w: 1080, h: 1350 };
export type CardKind = "summary" | "map" | "compare" | "cores";

type Palette = { bg: string; text: string; muted: string; accent: string; panel: string; shadow: string };
export function palette(bg: CardBg): Palette {
  if (bg === "light") return { bg: "#ffffff", text: "#0a0a0a", muted: "#555555", accent: "#5802ae", panel: "#f2ecfa", shadow: "none" };
  if (bg === "transparent") return { bg: "transparent", text: "#ffffff", muted: "#f0f0f0", accent: "#ffffff", panel: "rgba(0,0,0,0.35)", shadow: "0 2px 12px rgba(0,0,0,0.55)" };
  return { bg: "#5802ae", text: "#ffffff", muted: "#e5d4ff", accent: "#ffffff", panel: "rgba(255,255,255,0.12)", shadow: "none" };
}

const saira: CSSProperties = { fontFamily: "Saira, 'Saira Fallback', sans-serif", fontStyle: "italic", fontWeight: 800, letterSpacing: "-0.01em" };
const geist: CSSProperties = { fontFamily: "Geist, 'Geist Fallback', sans-serif" };

function Frame({ bg, size, firstName, children }: { bg: CardBg; size: CardSize; firstName: string | null; children: ReactNode }) {
  const p = palette(bg);
  return (
    <div style={{ width: size.w, height: size.h, background: p.bg, color: p.text, ...geist, display: "flex", flexDirection: "column", padding: 88, boxSizing: "border-box", textShadow: p.shadow, position: "relative", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <FourMark size={72} color={bg === "light" ? "#5802ae" : "#ffffff"} />
        <span style={{ ...saira, fontSize: 44 }}>4Core</span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 48 }}>{children}</div>
      {firstName && <div style={{ fontSize: 40, fontWeight: 600, color: p.muted }}>{firstName}</div>}
    </div>
  );
}

function Illustration({ kind, color, accent }: { kind: ComparisonIllustration; color: string; accent: string }) {
  const common = { width: 640, height: 360, viewBox: "0 0 320 180" } as const;
  switch (kind) {
    case "bus":
      return <svg {...common} aria-hidden="true"><rect x="40" y="20" width="240" height="130" rx="18" fill="#d7262b" /><rect x="58" y="36" width="204" height="34" rx="6" fill="#ffe9c7" /><rect x="58" y="84" width="204" height="34" rx="6" fill="#ffe9c7" /><circle cx="95" cy="155" r="18" fill={color} /><circle cx="225" cy="155" r="18" fill={color} /></svg>;
    case "cab":
      return <svg {...common} aria-hidden="true"><path d="M40 120 Q50 70 100 66 L220 66 Q270 70 280 120 Z" fill="#111111" stroke={color} strokeWidth="3" /><rect x="40" y="116" width="240" height="26" rx="8" fill="#111111" stroke={color} strokeWidth="3" /><rect x="140" y="50" width="40" height="16" rx="4" fill="#f5c400" /><circle cx="90" cy="148" r="18" fill={color} /><circle cx="230" cy="148" r="18" fill={color} /></svg>;
    case "phonebox":
      return <svg {...common} aria-hidden="true"><rect x="120" y="10" width="80" height="160" rx="8" fill="#d7262b" /><rect x="132" y="40" width="56" height="110" fill="#ffe9c7" /><path d="M132 77 H188 M132 114 H188 M160 40 V150" stroke="#d7262b" strokeWidth="4" /></svg>;
    case "piano":
      return <svg {...common} aria-hidden="true"><path d="M60 60 H220 Q280 60 280 110 L280 120 H60 Z" fill={color} /><rect x="60" y="120" width="220" height="20" fill={accent} /><path d="M80 140 V170 M260 140 V170" stroke={color} strokeWidth="8" /></svg>;
    case "track":
      return <svg {...common} aria-hidden="true"><rect x="30" y="30" width="260" height="120" rx="60" fill="none" stroke={color} strokeWidth="14" /><rect x="60" y="56" width="200" height="68" rx="34" fill="none" stroke={accent} strokeWidth="4" strokeDasharray="10 8" /></svg>;
    case "marathon":
      return <svg {...common} aria-hidden="true"><path d="M20 140 Q90 40 160 110 T300 60" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" /><circle cx="300" cy="60" r="14" fill={accent} /></svg>;
    case "bridge":
    case "pitch":
    default:
      return <svg {...common} aria-hidden="true"><rect x="20" y="20" width="280" height="140" rx="6" fill="#2f9e44" /><rect x="20" y="20" width="280" height="140" rx="6" fill="none" stroke="#ffffff" strokeWidth="4" /><path d="M160 20 V160" stroke="#ffffff" strokeWidth="4" /><circle cx="160" cy="90" r="26" fill="none" stroke="#ffffff" strokeWidth="4" /><rect x="20" y="60" width="36" height="60" fill="none" stroke="#ffffff" strokeWidth="4" /><rect x="264" y="60" width="36" height="60" fill="none" stroke="#ffffff" strokeWidth="4" /></svg>;
  }
}

function Radar({ entry, color, accent }: { entry: WorkoutEntry; color: string; accent: string }) {
  const scores = muscleScores(entry);
  const n = RADAR_GROUPS.length;
  const c = 300, r = 220;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return `${(c + Math.cos(a) * r * v).toFixed(1)},${(c + Math.sin(a) * r * v).toFixed(1)}`;
  };
  const label = (g: string) => MUSCLE_GROUPS.find((m) => m.id === g)?.label ?? g;
  return (
    <svg width="760" height="640" viewBox="-80 0 760 600" aria-label="Muscles worked">
      {[0.33, 0.66, 1].map((k) => <polygon key={k} points={RADAR_GROUPS.map((_, i) => pt(i, k)).join(" ")} fill="none" stroke={color} strokeOpacity="0.3" strokeWidth="2" />)}
      <polygon points={RADAR_GROUPS.map((g, i) => pt(i, Math.max(0.06, scores[g]))).join(" ")} fill={accent} fillOpacity="0.55" stroke={accent} strokeWidth="6" />
      {RADAR_GROUPS.map((g, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return <text key={g} x={c + Math.cos(a) * (r + 50)} y={c + Math.sin(a) * (r + 50) + 12} textAnchor="middle" fontSize="34" fontWeight="700" fill={color} style={geist}>{label(g)}</text>;
      })}
    </svg>
  );
}

export function ShareCard(props: { kind: CardKind; bg: CardBg; size: CardSize; stats: ShareStats; entry: WorkoutEntry; firstName: string | null; cores: CoreDatum[]; streak: number }) {
  const { kind, bg, size, stats, entry, firstName, cores, streak } = props;
  const p = palette(bg);
  const tall = size.h > 1500;
  if (kind === "summary") {
    const lines = summaryLines(stats);
    return (
      <Frame bg={bg} size={size} firstName={firstName}>
        <div style={{ ...saira, fontSize: tall ? 120 : 100, lineHeight: 1 }}>{entry.title}</div>
        <div style={{ display: "grid", gap: 28 }}>
          {lines.map((l) => (
            <div key={l.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `3px solid ${p.panel}`, paddingBottom: 18 }}>
              <span style={{ fontSize: 40, color: p.muted }}>{l.label}</span>
              <span style={{ ...saira, fontSize: 84, fontVariantNumeric: "tabular-nums" }}>{l.value}</span>
            </div>
          ))}
        </div>
        {stats.exercises.length > 0 && <div style={{ fontSize: 36, lineHeight: 1.45, color: p.muted }}>{stats.exercises.slice(0, tall ? 6 : 4).join(" · ")}</div>}
      </Frame>
    );
  }
  if (kind === "map") {
    const path = routeToSvgPath(entry.cardio?.route, 900, tall ? 1000 : 760);
    return (
      <Frame bg={bg} size={size} firstName={firstName}>
        <div style={{ ...saira, fontSize: 80 }}>{entry.cardio ? "Route" : "Muscles worked"}</div>
        <div style={{ display: "flex", justifyContent: "center" }}>
          {entry.cardio ? (
            path ? (
              <svg width="900" height={tall ? 1000 : 760} aria-label="Route"><path d={path} fill="none" stroke={p.accent} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /></svg>
            ) : (
              <div style={{ fontSize: 44, color: p.muted }}>{stats.activity ?? "Cardio"} · {stats.durationMin} min</div>
            )
          ) : (
            <Radar entry={entry} color={p.text} accent={bg === "light" ? "#5802ae" : "#c9a6ff"} />
          )}
        </div>
      </Frame>
    );
  }
  if (kind === "compare") {
    const cmp = comparisonFor(stats);
    return (
      <Frame bg={bg} size={size} firstName={firstName}>
        {cmp && <div style={{ display: "flex", justifyContent: "center" }}><Illustration kind={cmp.illus} color={p.text} accent={bg === "light" ? "#5802ae" : "#c9a6ff"} /></div>}
        <div style={{ ...saira, fontSize: tall ? 104 : 88, lineHeight: 1.05 }}>{cmp?.headline ?? "Session done."}</div>
        <div style={{ fontSize: 52, lineHeight: 1.3, color: p.muted }}>{cmp?.line ?? ""}</div>
      </Frame>
    );
  }
  return (
    <Frame bg={bg} size={size} firstName={firstName}>
      <div style={{ ...saira, fontSize: 96 }}>4 Cores today</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48 }}>
        {cores.map((core) => (
          <div key={core.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, background: p.panel, borderRadius: 40, padding: 40 }}>
            <HexRing core={core.id} percent={core.value} size={240} strokeWidth={22} closed={core.closed} />
            <span style={{ fontSize: 44, fontWeight: 700 }}>{core.name}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span style={{ ...saira, fontSize: 120, fontVariantNumeric: "tabular-nums" }}>{streak}</span>
        <StreakIcon size={110} />
        <span style={{ fontSize: 44, color: p.muted }}>day streak</span>
      </div>
    </Frame>
  );
}
