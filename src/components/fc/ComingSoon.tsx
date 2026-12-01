import { useState, type ReactNode } from "react";
import { InfoIcon } from "./icons";
import { F, Sheet } from "./ui";

export function ComingSoonInfo({
  title,
  detail,
  platform = "the iOS and Android apps",
  label,
}: {
  title: string;
  detail: string;
  platform?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={label ?? `About ${title}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        style={{ width: 36, height: 36, border: 0, background: "transparent", color: "var(--fc-text-muted)", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
      >
        <InfoIcon size={18} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <strong style={{ fontSize: 18 }}>Coming soon on {platform}</strong>
          <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>{detail}</p>
          <button type="button" className="fc-btn" onClick={() => setOpen(false)}>Got it</button>
        </div>
      </Sheet>
    </>
  );
}

export function DisabledFeatureRow({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 64, padding: "12px 0", borderTop: "1px solid var(--fc-border)", opacity: 0.72 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>{title}</div>
        <div style={{ ...F.sub, marginTop: 2 }}>{detail}</div>
      </div>
      {action}
    </div>
  );
}
