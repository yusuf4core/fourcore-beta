import { createPortal } from "react-dom";
import { toast } from "sonner";
import { FourMark } from "./Brand";
import { F } from "./ui";

export function PerfectDay({ open, onContinue }: { open: boolean; onContinue: () => void }) {
  if (!open) return null;

  const share = async () => {
    const text = "4 Cores closed. Perfect day with 4Core.";
    try {
      if (navigator.share) {
        await navigator.share({ title: "4Core perfect day", text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        toast.success("Perfect day copied");
      } else {
        toast.success("4 Cores closed");
      }
    } catch {
      // Closing the native share sheet needs no follow-up.
    }
  };

  return createPortal(
    <div className="fc-perfect fourcore-design" role="dialog" aria-modal="true" aria-labelledby="perfect-title">
      <FourMark size={112} color="#ffffff" draw />
      <h2 id="perfect-title" style={{ ...F.brand, fontSize: "clamp(42px, 11vw, 72px)", margin: 0, textAlign: "center" }}>4 Cores closed.</h2>
      <p style={{ ...F.data, fontFamily: "var(--fc-font-ocr)", fontSize: 24, color: "#e5d4ff", margin: 0 }}>+50 XP · Perfect day</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 12 }}>
        <button className="fc-btn-light" onClick={() => void share()}>Share</button>
        <button className="fc-btn" onClick={onContinue}>Continue</button>
      </div>
    </div>,
    document.body,
  );
}
