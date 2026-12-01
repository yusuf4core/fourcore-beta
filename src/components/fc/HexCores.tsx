import type { ReactNode } from "react";
import { CheckIcon, CoreIcon } from "./icons";
import { clampCorePct, summarizeCores, type CoreDatum, type CoreId } from "@/lib/fc/cores";

export const CORE_TOKEN: Record<CoreId, string> = {
  energy: "var(--fc-core-energy)",
  performance: "var(--fc-core-performance)",
  hydration: "var(--fc-core-hydration)",
  recovery: "var(--fc-core-recovery)",
};

// Pointy-top hexagon drawn clockwise starting from the top vertex.
export function hexPath(radius: number, centre = 36): string {
  const c = centre;
  const x = 0.8660254 * radius;
  const r2 = radius / 2;
  return `M ${c},${c - radius} L ${c + x},${c - r2} L ${c + x},${c + r2} L ${c},${c + radius} L ${c - x},${c + r2} L ${c - x},${c - r2} Z`;
}

export function HexRing({
  core,
  percent,
  size = 64,
  strokeWidth = 6,
  closed,
  children,
}: {
  core: CoreId;
  percent: number;
  size?: number;
  strokeWidth?: number;
  closed?: boolean;
  children?: ReactNode;
}) {
  const pct = clampCorePct(percent);
  const isClosed = closed ?? pct >= 100;
  const color = CORE_TOKEN[core];
  const view = 72;
  const radius = 29;
  const path = hexPath(radius, view / 2);
  const dash = isClosed ? 100 : pct;

  return (
    <div style={{ position: "relative", width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${view} ${view}`} aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeOpacity={0.18}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
        {dash > 0 && (
          <path
            className="fc-core-progress"
            d={path}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${dash} 100`}
          />
        )}
      </svg>
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color,
        }}
      >
        {children ?? (isClosed ? <CheckIcon size={Math.round(size * 0.34)} color={color} /> : <CoreIcon core={core} size={Math.round(size * 0.34)} color={color} />)}
      </span>
    </div>
  );
}

export function CoreBadge({ core, closed = false, size = 32 }: { core: CoreId; closed?: boolean; size?: number }) {
  const color = CORE_TOKEN[core];
  return (
    <span
      aria-hidden="true"
      style={{
        position: "relative",
        width: size,
        height: size,
        borderRadius: 10,
        background: closed ? "var(--fc-accent-soft)" : "var(--fc-surface-2)",
        color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <CoreIcon core={core} size={Math.round(size * 0.58)} />
      {closed && (
        <span
          style={{
            position: "absolute",
            right: -4,
            bottom: -4,
            width: 15,
            height: 15,
            borderRadius: 999,
            background: "#5802ae",
            color: "#ffffff",
            border: "1.5px solid var(--fc-surface)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CheckIcon size={10} />
        </span>
      )}
    </span>
  );
}

export const HexSwatch = CoreBadge;

export function HexCores({
  cores,
  onSelect,
  size = 64,
}: {
  cores: CoreDatum[];
  size?: number;
  onSelect?: ((id: CoreId) => void) | undefined;
}) {
  const { closedCount } = summarizeCores(cores);
  const label = cores.map((core) => `${core.name} core ${core.value}%`).join(", ");

  return (
    <div className="fc-cores-row" role="group" aria-label={`${closedCount} of 4 cores closed. ${label}`}>
      {cores.map((core) => {
        return (
          <button
            key={core.id}
            type="button"
            className="fc-core-tile"
            onClick={() => onSelect?.(core.id)}
            aria-label={`${core.name}: ${core.detail}, ${core.value}%`}
          >
            <HexRing core={core.id} percent={core.value} size={size} closed={core.closed} />
            <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2, color: "var(--fc-text)" }}>{core.name}</span>
            <span style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.2, color: "var(--fc-text-muted)", fontVariantNumeric: "tabular-nums" }}>
              {core.shortStatus}
            </span>
          </button>
        );
      })}
    </div>
  );
}
