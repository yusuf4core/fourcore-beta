import { useState } from "react";
import { toast } from "sonner";
import { F, Sheet } from "./ui";
import { canFluidMl } from "@/lib/fc/cores";
import { useDemo, useTodayLog, useTodayTotals } from "@/lib/fc/store";

export function WaterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDemo();
  const log = useTodayLog();
  const { waterMl, targets } = useTodayTotals();
  const [custom, setCustom] = useState("");
  const canMl = canFluidMl(log);
  const total = waterMl + canMl;

  const add = (ml: number) => {
    if (!Number.isFinite(ml) || ml < 50) return;
    const amount = Math.min(2000, Math.round(ml));
    s.addWater(amount);
    setCustom("");
    toast.success(`Added ${amount} ml water`);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Water log">
      <div>
        <div style={{ ...F.hero, fontSize: 40 }}>{(total / 1000).toFixed(1)} L</div>
        <p style={{ ...F.sub, margin: "6px 0 0" }}>of {(targets.waterMl / 1000).toFixed(1)} L today{canMl > 0 ? `, including ${canMl} ml from 4Core cans` : ""}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <button className="fc-btn-secondary" onClick={() => add(250)}>+250 ml</button>
        <button className="fc-btn" onClick={() => add(500)}>+500 ml</button>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={F.label}>Custom amount</span>
        <span style={{ display: "flex", gap: 8 }}>
          <input
            aria-label="Custom water amount in millilitres"
            inputMode="numeric"
            placeholder="750 ml"
            value={custom}
            onChange={(event) => setCustom(event.target.value.replace(/\D/g, ""))}
            style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", ...F.data, fontSize: 16 }}
          />
          <button className="fc-btn-secondary" disabled={!custom || Number(custom) < 50} onClick={() => add(Number(custom))}>Add</button>
        </span>
      </label>
      <p style={{ ...F.sub, margin: 0 }}>Each 4Core can adds 330 ml of fluid. Caffeine never fills a core.</p>
      <button className="fc-btn-secondary" onClick={onClose}>Done</button>
    </Sheet>
  );
}
