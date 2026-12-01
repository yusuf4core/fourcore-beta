import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const COLORS_SMALL = ["#5802ae", "#9b5cff", "#c25900", "#006699", "#0f766e"];
const COLORS_BIG = ["#5802ae", "#9b5cff", "#ff9f43", "#4cc3ff", "#3dd6b5", "#ffffff"];

export function ConfettiBurst({
  triggerKey,
  size = "small",
}: {
  triggerKey: number | string | null;
  size?: "small" | "big";
}) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!triggerKey || typeof window === "undefined") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setActive(true);
    const t = window.setTimeout(() => setActive(false), size === "big" ? 1300 : 850);
    return () => window.clearTimeout(t);
  }, [triggerKey, size]);

  if (!active || typeof document === "undefined") return null;

  const count = size === "big" ? 34 : 16;
  const palette = size === "big" ? COLORS_BIG : COLORS_SMALL;

  return createPortal(
    <div className="fc-confetti-layer" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => {
        const angle = (idx / count) * Math.PI * 2 + (idx % 3) * 0.14;
        const dist = (size === "big" ? 130 : 75) + (idx % 5) * (size === "big" ? 28 : 14);
        const dx = Math.round(Math.cos(angle) * dist);
        const dy = Math.round(Math.sin(angle) * dist - (size === "big" ? 50 : 25));
        const rot = (idx * 53) % 360;
        const color = palette[idx % palette.length]!;
        const w = size === "big" ? 8 + (idx % 4) : 6 + (idx % 3);
        const h = Math.round(w * 0.55);
        return (
          <span
            key={idx}
            className="fc-confetti-piece"
            style={{
              background: color,
              width: w,
              height: h,
              ["--dx" as string]: `${dx}px`,
              ["--dy" as string]: `${dy}px`,
              ["--rot" as string]: `${rot}deg`,
              animationDuration: size === "big" ? "1150ms" : "750ms",
            }}
          />
        );
      })}
    </div>,
    document.body,
  );
}

export function CountUpNumber({
  value,
  durationMs = 260,
  format = (n) => Math.round(n).toLocaleString("en-GB"),
}: {
  value: number;
  durationMs?: number;
  format?: (n: number) => string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    if (from === value || typeof window === "undefined") {
      setDisplay(value);
      return;
    }
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) raf = window.requestAnimationFrame(step);
      else setDisplay(value);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <>{format(display)}</>;
}