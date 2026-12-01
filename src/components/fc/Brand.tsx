import type { CSSProperties } from "react";
import { LOGO } from "@/lib/fc/data";

export const FOUR_PATH =
  "M619 722L744 628L746 627L747 625L752 597L757 570L757 568L756 567L653 645L550 723L549 723L549 722L579 544L610 366L608 364L607 363L545 410L482 456L470 466L458 475L458 477L458 478L494 478L530 478L530 480L529 482L521 531L512 580L511 581L511 582L327 582L144 582L144 581L144 580L451 350L757 119L758 119L758 120L727 299L696 477L696 478L696 478L735 478L774 478L777 459L780 440L780 439L780 438L762 438L745 438L745 436L745 434L780 229L816 24L816 24L815 24L421 321L26 618L25 619L24 621L25 622L25 624L275 624L524 624L524 627L523 630L508 721L492 812L491 815L491 818L492 817L494 817L619 722Z";

export function FourMark({
  size = 24,
  color = "currentColor",
  style,
  className,
  label,
  draw = false,
}: {
  size?: number;
  color?: string;
  style?: CSSProperties;
  className?: string;
  label?: string;
  draw?: boolean;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="20 20 800 802"
      width={size}
      height={size}
      className={className}
      style={{ color, display: "inline-block", flexShrink: 0, ...style }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      <path
        className={draw ? "fc-four-draw-path" : undefined}
        pathLength={draw ? 1 : undefined}
        fill="currentColor"
        stroke={draw ? "currentColor" : undefined}
        strokeWidth={draw ? 8 : undefined}
        d={FOUR_PATH}
      />
    </svg>
  );
}

export function Wordmark({ height = 22, style }: { height?: number; style?: CSSProperties }) {
  return <img alt="4Core" src={LOGO} style={{ height, width: "auto", display: "block", ...style }} />;
}

export function FourAppIcon({ size = 38 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        background: "#000000",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <FourMark size={Math.round(size * 0.62)} color="#ffffff" />
    </span>
  );
}

export function CoachAvatar({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: "#5802ae",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <FourMark size={Math.round(size * 0.56)} color="#ffffff" />
    </span>
  );
}

export function FourSplash() {
  return (
    <div
      className="fourcore-design"
      style={{
        minHeight: "100dvh",
        background: "#000000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-label="Loading 4Core"
      role="status"
    >
      <FourMark size={56} color="#ffffff" className="fc-pulse" />
    </div>
  );
}