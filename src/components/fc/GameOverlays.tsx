import { useEffect } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { FourMark } from "./Brand";
import { ConfettiBurst, CountUpNumber } from "./Feedback";
import { HexRing } from "./HexCores";
import { XpIcon } from "./icons";
import { F } from "./ui";
import { useDemo } from "@/lib/fc/store";

export function XpToastBar() {
  const xpToast = useDemo((s) => s.xpToast);
  const clearXpToast = useDemo((s) => s.clearXpToast);

  useEffect(() => {
    if (!xpToast) return;
    const id = window.setTimeout(() => clearXpToast(), 2000);
    return () => window.clearTimeout(id);
  }, [xpToast, clearXpToast]);

  if (!xpToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fc-xp-toast"
      style={{
        position: "fixed",
        left: "50%",
        bottom: "calc(82px + env(safe-area-inset-bottom))",
        transform: "translateX(-50%)",
        zIndex: 75,
        background: "#000000",
        color: "#ffffff",
        border: "1px solid rgba(155,92,255,0.65)",
        borderRadius: 999,
        padding: "10px 18px",
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        boxShadow: "0 12px 32px rgba(0,0,0,0.38)",
        maxWidth: "calc(100vw - 32px)",
        pointerEvents: "none",
      }}
    >
      <XpIcon size={18} color="#9b5cff" />
      <span style={{ fontFamily: "var(--fc-font-display)", fontWeight: 800, fontSize: 18, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
        +<CountUpNumber value={xpToast.xp} /> XP
      </span>
      <span style={{ fontFamily: "var(--fc-font-body)", fontSize: 14, color: "#e5e5e5", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {xpToast.label}
      </span>
    </div>
  );
}

export function CelebrationModal() {
  const celebration = useDemo((s) => s.activeCelebration);
  const dismiss = useDemo((s) => s.dismissCelebration);
  const dismissPerfectDay = useDemo((s) => s.dismissPerfectDay);
  const dismissSundayResult = useDemo((s) => s.dismissSundayResult);

  if (!celebration || typeof document === "undefined") return null;

  const close = () => {
    if (celebration.kind === "perfect_day") dismissPerfectDay();
    if (celebration.kind === "league_promoted") dismissSundayResult();
    dismiss();
  };

  const share = async (text: string) => {
    try {
      if (navigator.share) await navigator.share({ title: "4Core", text });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        toast.success("Copied to share");
      }
    } catch {
      // User dismissed share sheet.
    }
  };

  if (celebration.kind === "perfect_day") {
    return createPortal(
      <div className="fc-perfect fourcore-design" role="dialog" aria-modal="true" aria-labelledby="cel-title">
        <ConfettiBurst triggerKey="perfect-day-modal" size="big" />
        <FourMark size={112} color="#ffffff" draw />
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }} aria-label="All 4 Cores closed">
          {(["energy", "performance", "hydration", "recovery"] as const).map((id) => (
            <HexRing key={id} core={id} percent={100} size={52} strokeWidth={5} closed />
          ))}
        </div>
        <h2 id="cel-title" style={{ ...F.brand, fontSize: "clamp(42px, 11vw, 72px)", margin: 0, textAlign: "center" }}>
          4 Cores closed.
        </h2>
        <p style={{ ...F.data, fontFamily: "var(--fc-font-ocr)", fontSize: 24, color: "#e5d4ff", margin: 0 }}>
          +50 XP · Perfect day
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 12 }}>
          <button className="fc-btn-light" onClick={() => void share("4 Cores closed. Perfect day with 4Core.")}>Share</button>
          <button className="fc-btn" onClick={close}>Continue</button>
        </div>
      </div>,
      document.body,
    );
  }

  if (celebration.kind === "level_up") {
    return createPortal(
      <div className="fc-perfect fourcore-design" role="dialog" aria-modal="true" aria-labelledby="cel-title">
        <FourMark size={112} color="#ffffff" draw />
        <h2 id="cel-title" style={{ ...F.brand, fontSize: "clamp(48px, 12vw, 76px)", margin: 0, textAlign: "center" }}>
          Level {celebration.level}.
        </h2>
        {celebration.titleChanged && (
          <p style={{ fontFamily: "var(--fc-font-display)", fontWeight: 700, fontSize: 24, color: "#e5d4ff", margin: 0 }}>
            New title: {celebration.title}
          </p>
        )}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 12 }}>
          <button className="fc-btn" onClick={close}>Continue</button>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="fc-perfect fourcore-design" role="dialog" aria-modal="true" aria-labelledby="cel-title">
      <FourMark size={112} color="#ffffff" draw />
      <h2 id="cel-title" style={{ ...F.brand, fontSize: "clamp(40px, 10vw, 68px)", margin: 0, textAlign: "center" }}>
        {celebration.toTier} league.
      </h2>
      <p style={{ ...F.body, color: "#e5d4ff", margin: 0 }}>
        Finished #{celebration.rank} and moved up.{celebration.pointsWon > 0 ? ` +${celebration.pointsWon} points banked.` : ""}
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 12 }}>
        <button className="fc-btn" onClick={close}>Continue</button>
      </div>
    </div>,
    document.body,
  );
}