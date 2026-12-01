import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "@tanstack/react-router";
import { CoachAvatar, FourMark } from "./Brand";
import { CountUpNumber } from "./Feedback";
import { BackIcon, CloseIcon, HelpIcon, InboxIcon, PointsIcon, SettingsIcon, StreakIcon } from "./icons";
import { caffeineState, todayKey } from "@/lib/fc/data";
import { formatStreakLabel } from "@/lib/fc/onboarding";
import { fmtInt } from "@/lib/fc/simple";
import { useDemo } from "@/lib/fc/store";
import { NotificationBell, NotificationInboxSheet } from "./NotificationCenter";

const label: CSSProperties = { fontFamily: "var(--fc-font-body)", fontSize: 14, fontWeight: 600, letterSpacing: 0, lineHeight: 1.35 };
const brand: CSSProperties = { fontFamily: "var(--fc-font-display)", fontStretch: "125%", fontStyle: "italic", fontWeight: 900, textTransform: "uppercase", lineHeight: 0.96 };
const data: CSSProperties = { fontFamily: "var(--fc-font-body)", fontSize: 13, fontVariantNumeric: "tabular-nums", lineHeight: 1.35 };

export const F = {
  label,
  bebas: label,
  title: { fontFamily: "var(--fc-font-display)", fontWeight: 700, lineHeight: 1.08 } as CSSProperties,
  brand,
  big: brand,
  hero: { fontFamily: "var(--fc-font-display)", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" } as CSSProperties,
  num: { fontFamily: "var(--fc-font-body)", fontWeight: 800, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" } as CSSProperties,
  data,
  ocr: data,
  body: { fontFamily: "var(--fc-font-body)", fontSize: 16, lineHeight: 1.5 } as CSSProperties,
  sub: { fontFamily: "var(--fc-font-body)", fontSize: 14, lineHeight: 1.45, color: "var(--fc-text-muted)" } as CSSProperties,
  subDark: { fontFamily: "var(--fc-font-body)", fontSize: 14, lineHeight: 1.45, color: "#d8d8d8" } as CSSProperties,
};

export const card: CSSProperties = {
  background: "var(--fc-surface)",
  color: "var(--fc-text)",
  border: 0,
  borderRadius: 16,
  padding: 16,
  display: "flex",
  flexDirection: "column",
  gap: 16,
  minWidth: 0,
};

function safeChipColor(color: string, dark?: boolean): string {
  const low = color.toLowerCase();
  if (low === "#56d402" || low === "#15732a") return dark ? "#ffffff" : "var(--fc-accent-text)";
  if (low === "#5802ae") return dark ? "#ffffff" : "var(--fc-accent-text)";
  if (low === "#4a4a4a") return dark ? "#d8d8d8" : "var(--fc-text-muted)";
  if (low === "#ef6003" || low === "#b84400") return dark ? "#ff944d" : "var(--fc-warn)";
  if (low === "#eb0448" || low === "#b40036") return dark ? "#ff5c8a" : "var(--fc-danger)";
  return color;
}

export function Chip({ children, color = "#4a4a4a", border, dark, style }: { children: ReactNode; color?: string | undefined; border?: string | undefined; dark?: boolean | undefined; style?: CSSProperties | undefined }) {
  const fg = safeChipColor(color, dark);
  const purpleOnDark = Boolean(dark && color.toLowerCase() === "#5802ae");
  return (
    <span style={{ fontFamily: "var(--fc-font-body)", fontSize: 13, fontWeight: 600, lineHeight: 1.2, border: `1px solid ${purpleOnDark ? "#5802ae" : border ?? fg}`, background: purpleOnDark ? "#5802ae" : undefined, color: purpleOnDark ? "#ffffff" : fg, padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", ...style }}>
      {children}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span style={{ fontFamily: "var(--fc-font-body)", fontSize: 13, fontWeight: 600, lineHeight: 1.2, border: "1px solid var(--fc-border-strong)", color: "var(--fc-text)", padding: "3px 10px", borderRadius: 999, display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}>{children}</span>;
}

export function StreakBadge({
  days,
  size = 16,
  fontSize = 14,
  color,
}: {
  days: number;
  size?: number;
  fontSize?: number;
  color?: string;
}) {
  return (
    <span
      aria-label={formatStreakLabel(days)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        fontFamily: "var(--fc-font-body)",
        fontSize,
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
        color: color ?? "inherit",
        whiteSpace: "nowrap",
      }}
    >
      <span>{days}</span>
      <StreakIcon size={size} />
    </span>
  );
}

export function Primary({ children, onClick, disabled, style, light }: { children: ReactNode; onClick?: () => void; disabled?: boolean; style?: CSSProperties; light?: boolean }) {
  return <button className={light ? "fc-btn-light" : "fc-btn"} disabled={disabled} onClick={onClick} style={style}>{children}</button>;
}

export function Toggle({ on, onChange, label: toggleLabel }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button aria-label={toggleLabel} aria-pressed={on} onClick={() => onChange(!on)} className="fc-toggle" style={{ "--fc-toggle-bg": on ? "#5802ae" : "#4a4a4a" } as CSSProperties}><span style={{ left: on ? 23 : 3 }} /></button>;
}

export function ToggleRow({ title, desc, on, onChange, dark }: { title: string; desc?: string; on: boolean; onChange: (v: boolean) => void; dark?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderTop: `1px solid ${dark ? "rgba(255, 255, 255, 0.16)" : "var(--fc-border)"}` }}>
      <div style={{ flex: "1 1 0%", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontWeight: 600, fontSize: 16, lineHeight: 1.4 }}>{title}</div>
        {desc && <div style={{ fontSize: 14, color: dark ? "#d8d8d8" : "var(--fc-text-muted)", lineHeight: 1.45 }}>{desc}</div>}
      </div>
      <Toggle on={on} onChange={onChange} label={title} />
    </div>
  );
}

export function CaffeineBar({ total }: { total: number }) {
  const st = caffeineState(total);
  return (
    <div style={{ position: "relative", height: 10, borderRadius: 2, background: "var(--fc-track)" }}>
      <div className="fc-grow" style={{ height: "100%", width: `${Math.min(100, (total / 400) * 100)}%`, background: st.color === "#5802ae" ? "var(--fc-accent-text)" : st.color, borderRadius: 2 }} />
      <div style={{ position: "absolute", left: "75%", top: -4, width: 2, height: 18, background: "var(--fc-text)" }} />
    </div>
  );
}

export function CaffeineCard({ total, scale, action }: { total: number; scale?: boolean; action?: ReactNode }) {
  const st = caffeineState(total);
  const labelText = st.chip === "in range" ? "In range" : st.chip.charAt(0).toUpperCase() + st.chip.slice(1);
  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><span style={F.label}>Caffeine today</span><Chip color={st.chip === "in range" ? "#4a4a4a" : st.color}>{labelText}</Chip></div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><span style={{ ...F.hero, fontSize: 32 }}>{total}</span><span style={{ ...F.data, color: "var(--fc-text-muted)" }}>/ 400 mg</span></div>
      <CaffeineBar total={total} />
      {scale && <div style={{ position: "relative", height: 18, ...F.data, color: "var(--fc-text-muted)" }}><span style={{ position: "absolute", left: 0 }}>0</span><span style={{ position: "absolute", left: "75%", transform: "translateX(-50%)" }}>300</span><span style={{ position: "absolute", right: 0 }}>400</span></div>}
      <div style={{ ...F.body, color: "var(--fc-text)", textWrap: "pretty" }}>{st.msg}</div>
      {action}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  children,
  title,
  sidePanel = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title: string;
  sidePanel?: boolean | undefined;
}) {
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setDragY(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className={`fc-sheet-wrap fourcore-design${sidePanel ? " fc-side-panel-wrap" : ""}`} onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={`fc-sheet${sidePanel ? " fc-side-panel" : ""}`}
        onClick={(event) => event.stopPropagation()}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined}
        onTouchStart={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop <= 0) startY.current = e.touches[0]?.clientY ?? null;
          else startY.current = null;
        }}
        onTouchMove={(e) => {
          if (startY.current === null) return;
          const delta = (e.touches[0]?.clientY ?? startY.current) - startY.current;
          if (delta > 0) setDragY(delta);
        }}
        onTouchEnd={() => {
          if (dragY > 70) onClose();
          setDragY(0);
          startY.current = null;
        }}
      >
        <div className="fc-sheet-handle" aria-hidden="true" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <span style={{ ...F.title, fontSize: 24 }}>{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ minHeight: 48, padding: "0 8px", border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 15, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <span>Close</span>
            <CloseIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function SubScreenHeader({ title, backLabel = "Back", onBack }: { title: string; backLabel?: string; onBack: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
      <button
        type="button"
        className="fc-btn-secondary"
        onClick={onBack}
        aria-label={backLabel}
        style={{ height: 48, padding: "0 14px", gap: 6, flexShrink: 0 }}
      >
        <BackIcon size={18} />
        <span>{backLabel}</span>
      </button>
      <h2 style={{ ...F.title, fontSize: 22, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h2>
    </div>
  );
}

export function AppHeader({
  title,
  backTo,
  onBack,
  backLabel = "Back",
  showBell = false,
}: {
  title: string;
  backTo?: string | undefined;
  onBack?: (() => void) | undefined;
  backLabel?: string | undefined;
  showBell?: boolean | undefined;
}) {
  const nav = useNavigate();
  const points = useDemo((state) => state.points);
  const streakDays = useDemo((state) => state.streakDays);
  const secured = useDemo((state) => state.streakLastSecuredDate === todayKey());
  const name = useDemo((state) => state.name);
  const unread = useDemo((state) => state.notifications.filter((n) => !n.read).length);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "4C";

  const handleBack = () => {
    if (onBack) onBack();
    else if (backTo) void nav({ to: backTo });
  };

  const hasBack = Boolean(onBack || backTo);

  const menuRow: CSSProperties = {
    width: "100%",
    minHeight: 52,
    padding: "12px 14px",
    borderRadius: 12,
    border: 0,
    background: "var(--fc-surface-2)",
    color: "var(--fc-text)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    textAlign: "left",
    fontSize: 16,
    fontWeight: 600,
  };

  return (
    <>
      <header className="fc-app-header">
        <div className="fc-app-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            {hasBack ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label={backLabel}
                style={{
                  width: 44,
                  height: 44,
                  minHeight: 44,
                  marginLeft: -8,
                  border: 0,
                  borderRadius: 999,
                  background: "transparent",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <BackIcon size={22} color="#ffffff" />
              </button>
            ) : (
              <FourMark size={22} color="#ffffff" />
            )}
            <h1 className="fc-screen-title">{title}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <Link
              to="/streak"
              aria-label={`${formatStreakLabel(streakDays)}, ${secured ? "today secured" : "today not secured"}`}
              className="fc-streak-pill"
              style={{ border: secured ? 0 : "1px solid rgba(255,255,255,0.28)", background: secured ? "#5802ae" : "transparent" }}
            >
              <span>{streakDays}</span><StreakIcon size={16} />
            </Link>
            <Link to="/rewards" aria-label={`${fmtInt(points)} points, open Rewards`} className="fc-points-pill">
              <PointsIcon size={15} color="#ffffff" />
              <CountUpNumber value={points} format={(n) => `${fmtInt(n)} pts`} />
            </Link>
            {showBell && <NotificationBell />}
            <button
              type="button"
              className="fc-avatar-btn"
              aria-label={unread > 0 ? `Account menu, ${unread} unread` : "Account menu"}
              onClick={() => setMenuOpen(true)}
            >
              <span>{initials}</span>
              {unread > 0 && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: 7,
                    right: 7,
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: "#eb0448",
                    border: "2px solid #000000",
                  }}
                />
              )}
            </button>
          </div>
        </div>
      </header>
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={name}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button type="button" style={menuRow} onClick={() => { setMenuOpen(false); void nav({ to: "/profile" }); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 32, height: 32, borderRadius: 999, background: "#5802ae", color: "#ffffff", fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{initials}</span>
              Profile
            </span>
            <span aria-hidden style={{ color: "var(--fc-text-muted)" }}>›</span>
          </button>
          <button type="button" style={menuRow} onClick={() => { setMenuOpen(false); setInboxOpen(true); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
              <InboxIcon size={20} color="var(--fc-accent-text)" />
              Inbox
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {unread > 0 && <Chip color="#eb0448">{unread > 9 ? "9+" : unread}</Chip>}
              <span aria-hidden style={{ color: "var(--fc-text-muted)" }}>›</span>
            </span>
          </button>
          <button type="button" style={menuRow} onClick={() => { setMenuOpen(false); void nav({ to: "/coach" }); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
              <CoachAvatar size={26} />
              4Core Coach
            </span>
            <span aria-hidden style={{ color: "var(--fc-text-muted)" }}>›</span>
          </button>
          <button type="button" style={menuRow} onClick={() => { setMenuOpen(false); void nav({ to: "/profile", search: { view: "help" } }); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
              <HelpIcon size={20} color="var(--fc-accent-text)" />
              Help
            </span>
            <span aria-hidden style={{ color: "var(--fc-text-muted)" }}>›</span>
          </button>
          <button type="button" style={menuRow} onClick={() => { setMenuOpen(false); void nav({ to: "/profile", search: { view: "settings" } }); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
              <SettingsIcon size={20} color="var(--fc-accent-text)" />
              Settings
            </span>
            <span aria-hidden style={{ color: "var(--fc-text-muted)" }}>›</span>
          </button>
        </div>
      </Sheet>
      <NotificationInboxSheet open={inboxOpen} onClose={() => setInboxOpen(false)} />
    </>
  );
}

export function PageHeader({
  title,
  backTo,
  onBack,
  backLabel,
  showBell,
}: {
  eyebrow?: string;
  title?: string;
  backTo?: string | undefined;
  onBack?: (() => void) | undefined;
  backLabel?: string | undefined;
  showBell?: boolean | undefined;
}) {
  return <AppHeader title={title ?? "4Core"} backTo={backTo} onBack={onBack} backLabel={backLabel} showBell={showBell} />;
}

export function SegmentedControl<T extends string>({ options, value, onChange, ariaLabel }: { options: ReadonlyArray<{ id: T; label: string }>; value: T; onChange: (v: T) => void; ariaLabel: string }) {
  return (
    <div className="fc-seg-bar">
      <div className="fc-seg-track" role="tablist" aria-label={ariaLabel}>
        {options.map((option) => <button key={option.id} type="button" role="tab" aria-selected={value === option.id} className="fc-seg-btn" onClick={() => onChange(option.id)}>{option.label}</button>)}
      </div>
    </div>
  );
}

export function ProgressRing({ value, label: ringLabel, display, color = "var(--fc-accent-text)" }: { value: number; label: string; display: string; color?: string }) {
  const pct = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const stroke = color.toLowerCase() === "#5802ae" ? "var(--fc-accent-text)" : color;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 0 }}>
      <div style={{ position: "relative", width: 84, height: 84, flexShrink: 0 }}>
        <svg width={84} height={84} viewBox="0 0 84 84" style={{ transform: "rotate(-90deg)" }} aria-hidden>
          <circle cx={42} cy={42} r={radius} fill="none" stroke="var(--fc-track)" strokeWidth={7} />
          <circle cx={42} cy={42} r={radius} fill="none" stroke={stroke} strokeWidth={7} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct / 100)} style={{ transition: "stroke-dashoffset 360ms cubic-bezier(0.22,1,0.36,1)" }} />
        </svg>
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...F.num, fontSize: 20, color: "var(--fc-text)" }}>{display}</span>
      </div>
      <span style={{ fontSize: 14, lineHeight: 1.3, fontWeight: 600, color: "var(--fc-text)", textAlign: "center" }}>{ringLabel}</span>
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div style={{ ...card, alignItems: "flex-start", gap: 12 }}>
      <FourMark size={44} color="var(--fc-text)" style={{ opacity: 0.1 }} />
      <div style={{ fontWeight: 700, fontSize: 18, color: "var(--fc-text)" }}>{title}</div>
      <div style={{ ...F.sub, maxWidth: "46ch" }}>{message}</div>
      {action}
    </div>
  );
}

export const body: CSSProperties = { padding: "clamp(16px, 3.5vw, 32px)" };
export const grid: CSSProperties = { maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 16, alignItems: "start" };

export const TAB_ICONS = {
  today: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  intake: "M12 3c3.5 4.5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.5 6-11z",
  scan: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16",
  plus: "M12 5v14M5 12h14",
  train: "M3 12h4l3-8 4 16 3-8h4",
  coach: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  squad: "M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-2a4 4 0 0 0-3-3.87M16 2.13a4 4 0 0 1 0 7.75",
  rewards: "M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
} as const;

export function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return <svg fill="none" width={size} height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} viewBox="0 0 24 24"><path d={d} /></svg>;
}
