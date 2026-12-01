import type { CSSProperties, ReactNode } from "react";
import type { CoreId } from "@/lib/fc/cores";

export type IconProps = {
  size?: number | undefined;
  color?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
};

function Svg({
  size = 24,
  color = "currentColor",
  className,
  style,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0, display: "inline-block", ...style }}
    >
      {children}
    </svg>
  );
}

/* ---------- 4 Cores ---------- */
export function EnergyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1Z" />
      <path d="M9.5 7.5v3.2a2.5 2.5 0 0 0 5 0V7.5" />
      <path d="M12 7.5v9" />
    </Svg>
  );
}

export function PerformanceIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 17 12 10l7 7" />
      <path d="M5 11.5 12 4.5l7 7" />
    </Svg>
  );
}

export function HydrationIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.2C8.4 7.7 6 10.9 6 14.3a6 6 0 0 0 12 0c0-3.4-2.4-6.6-6-11.1Z" />
      <path d="M9.5 15.2a2.7 2.7 0 0 0 2.7 2.2" />
    </Svg>
  );
}

export function RecoveryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19.5 14.8A7.5 7.5 0 0 1 9.2 4.5a7.5 7.5 0 1 0 10.3 10.3Z" />
      <path d="M16.5 4.2 19 5.6v2.8l-2.5 1.4L14 8.4V5.6Z" />
    </Svg>
  );
}

export function CoreIcon({ core, ...props }: IconProps & { core: CoreId }) {
  if (core === "energy") return <EnergyIcon {...props} />;
  if (core === "performance") return <PerformanceIcon {...props} />;
  if (core === "hydration") return <HydrationIcon {...props} />;
  return <RecoveryIcon {...props} />;
}

/* ---------- Food and drink ---------- */
export function MealIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="7.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M3 7v10M21 7v5a2 2 0 0 1-2 2h0v3" />
    </Svg>
  );
}

export function SnackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 12h15a7.5 7.5 0 0 1-15 0Z" />
      <path d="M8 19.5h8" />
      <path d="M9 8.5 10.5 6M15 8.5 13.5 6" />
    </Svg>
  );
}

export function WaterGlassIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 4h12l-1.5 16h-9L6 4Z" />
      <path d="M7.2 12.5c1.8-1 3.4 1 4.8 0s3-1 4.8 0" />
    </Svg>
  );
}

export function CanIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.5 3h7l1.5 2.5v13L15.5 21h-7L7 18.5v-13L8.5 3Z" />
      <path d="M7 6.5h10M7 17.5h10" />
      <path d="M12 9.5 14 12l-2 2.5L10 12Z" />
    </Svg>
  );
}

export function ProteinIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 19.5 7.3v9.4L12 21l-7.5-4.3V7.3Z" />
      <path d="M9.5 15.5v-7h3.2a2.1 2.1 0 0 1 0 4.2H9.5" />
    </Svg>
  );
}

export function CarbsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20V5" />
      <path d="M12 8c-2.5 0-4-1.2-4-3.2 2 0 4 1.2 4 3.2Z" />
      <path d="M12 11.5c2.5 0 4-1.2 4-3.2-2 0-4 1.2-4 3.2Z" />
      <path d="M12 15c-2.5 0-4-1.2-4-3.2 2 0 4 1.2 4 3.2Z" />
      <path d="M12 18c2.5 0 4-1.2 4-3.2-2 0-4 1.2-4 3.2Z" />
    </Svg>
  );
}

export function FatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <ellipse cx="12" cy="13" rx="6.5" ry="7.5" />
      <circle cx="12" cy="14.5" r="2.6" />
      <path d="M12 5.5V3.5" />
    </Svg>
  );
}

export function FibreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 19c2-7 7-12 14-14-1 7-6 12-14 14Z" />
      <path d="M5 19 13 11" />
    </Svg>
  );
}

export function CaffeineIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13.5 2.5 6 13h5.5L10.5 21.5 18 11h-5.5Z" />
    </Svg>
  );
}

export function CreatineIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5 19.5 7v10L12 21.5 4.5 17V7Z" />
      <path d="M12 2.5v19M4.5 7l15 10M19.5 7l-15 10" />
    </Svg>
  );
}

/* ---------- Training and rest ---------- */
export function StrengthIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.5 9.5v5M17.5 9.5v5M4 10.5v3M20 10.5v3M6.5 12h11" />
    </Svg>
  );
}

export function RunIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="14.5" cy="5" r="1.8" />
      <path d="M9 10.5 12.5 9l2.5 2.5 3.5.5" />
      <path d="M12.5 9 11 14l-4 2.5" />
      <path d="M11 14l3.5 2.5-1 4" />
    </Svg>
  );
}

export function RideIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6.5" cy="16.5" r="3.5" />
      <circle cx="17.5" cy="16.5" r="3.5" />
      <path d="M6.5 16.5 10.5 9h4l3 7.5M10.5 9l1.5 7.5h-5.5M14 6.5h2.5" />
    </Svg>
  );
}

export function RestDayIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 17.5v-7M3.5 14h17v3.5" />
      <path d="M7 14v-2.5a2 2 0 0 1 2-2h7.5a4 4 0 0 1 4 4V14" />
      <circle cx="6.8" cy="9.5" r="1.3" />
    </Svg>
  );
}

export function SleepIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19 14.5A7 7 0 0 1 9.5 5a7 7 0 1 0 9.5 9.5Z" />
      <path d="M14.5 5h4l-4 4h4" />
    </Svg>
  );
}

export function HeartRateIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.3 12 20 12 20Z" />
    </Svg>
  );
}

export function HrvIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.3 12 20 12 20Z" />
      <path d="M7.5 12h2l1.3-2.5 2 5 1.3-2.5h2.4" />
    </Svg>
  );
}

export function ReadinessIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 16.5a8.5 8.5 0 1 1 15 0" />
      <path d="M12 15.5 16 10" />
      <circle cx="12" cy="15.5" r="1.5" />
    </Svg>
  );
}

export function PrIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5 19.5 6.8v7.4L12 18.5l-7.5-4.3V6.8Z" />
      <path d="M9.5 10.5 12 8l2.5 2.5M12 8v5.5M8.5 21.5h7" />
    </Svg>
  );
}

export function TimerIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 13V9.2M9.5 3h5M17.5 7.5l1.5-1.5" />
    </Svg>
  );
}

/* ---------- Game and social ---------- */
export const STREAK_FLAME_COLOR = "#F26B1D";

export function StreakIcon({ size = 24, color = STREAK_FLAME_COLOR, className, style }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0, display: "inline-block", ...style }}
    >
      <path
        d="M12.6 2.4c.5 3.1-1.3 5-2.7 6.5-1.4 1.5-2.9 3.1-2.9 6.1a5 5 0 0 0 10 0c0-2.6-1.4-4.7-2.6-6.2-.2 1.2-.9 2-1.9 2.3.9-2.2 1.1-5.6.1-8.7Z"
        fill={color}
      />
      <path
        d="M12 19.2a2.4 2.4 0 0 1-2.4-2.4c0-1.4.9-2.4 1.9-3.4.5 1 .9 1.6 1.8 2.1.7.4 1.1 1 1.1 1.3a2.4 2.4 0 0 1-2.4 2.4Z"
        fill="#FFD27D"
      />
    </svg>
  );
}

export function PointsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5 20 7.2v9.6L12 21.5 4 16.8V7.2Z" />
      <path d="M12 6.5 16.5 9.1v5.8L12 17.5 7.5 14.9V9.1Z" />
    </Svg>
  );
}

export function XpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 14.2 9.8 21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z" />
    </Svg>
  );
}

export function QuestIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5 20 7.1v9.8L12 21.5 4 16.9V7.1Z" />
      <path d="M8.5 12.2 11 14.7 15.8 9.6" />
    </Svg>
  );
}

export function BadgeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 18.5 6.8v7.4L12 18l-6.5-3.8V6.8Z" />
      <path d="M9 17.2 7.5 21.5 12 19.5l4.5 2-1.5-4.3" />
    </Svg>
  );
}

export function LeagueIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 19.5 6v6c0 4.5-3.1 7.6-7.5 9-4.4-1.4-7.5-4.5-7.5-9V6Z" />
      <path d="M9.5 11.5 12 9l2.5 2.5" />
    </Svg>
  );
}

export function FriendsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M16.5 14.5a4.5 4.5 0 0 1 4 4.5" />
    </Svg>
  );
}

export function CrewIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5 20 7.1v9.8L12 21.5 4 16.9V7.1Z" />
      <circle cx="12" cy="9.5" r="2" />
      <path d="M8.5 15.8a3.5 3.5 0 0 1 7 0" />
    </Svg>
  );
}

export function ChallengeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 17 12 10l7 7" />
      <path d="M5 7 12 14l7-7" />
    </Svg>
  );
}

export function TrainTogetherIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="7.5" r="2.3" />
      <circle cx="16" cy="7.5" r="2.3" />
      <path d="M4.5 17.5a3.5 3.5 0 0 1 7 0M12.5 17.5a3.5 3.5 0 0 1 7 0" />
      <path d="M9.5 12h5" />
    </Svg>
  );
}

/* ---------- Navigation and utility ---------- */
export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 5 8 12l7 7" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 10.5v5.5M12 7.5h.01" />
    </Svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.2a2.5 2.5 0 0 1 4.8.8c0 1.6-2.3 2-2.3 3.5M12 17h.01" />
    </Svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6S18 15 18 8.5Z" />
      <path d="M10.2 20a2 2 0 0 0 3.6 0" />
    </Svg>
  );
}

export function ScanIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5 10 17.5 19 7" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </Svg>
  );
}

export function ThumbUpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 11v9H4v-9h3Z" />
      <path d="M7 11l3.2-6.4A1.8 1.8 0 0 1 13.6 5.5L13 9.5h5.5a2 2 0 0 1 1.9 2.5l-1.3 5.5a2.5 2.5 0 0 1-2.4 2H7" />
    </Svg>
  );
}

export function ThumbDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 13V4H4v9h3Z" />
      <path d="M7 13l3.2 6.4a1.8 1.8 0 0 0 3.4-.9L13 14.5h5.5a2 2 0 0 0 1.9-2.5l-1.3-5.5a2.5 2.5 0 0 0-2.4-2H7" />
    </Svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V10A1.5 1.5 0 0 1 4 8.5Z" />
      <circle cx="12" cy="14" r="3.2" />
    </Svg>
  );
}

export function RepeatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M17 3l3 3-3 3" />
      <path d="M4 11V9a3 3 0 0 1 3-3h13" />
      <path d="M7 21l-3-3 3-3" />
      <path d="M20 13v2a3 3 0 0 1-3 3H4" />
    </Svg>
  );
}

export function MoreHorizontalIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="18" cy="12" r="1.4" />
    </Svg>
  );
}

export function InboxIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h16l1.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19v-4.5L4 6Z" />
      <path d="M2.5 14.5H8l1.5 2.5h5l1.5-2.5h5.5" />
    </Svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M3 12h2.5M18.5 12H21M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </Svg>
  );
}