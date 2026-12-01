import { createFileRoute, Navigate, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import "../designs/4core-styles.css";
import { FourSplash } from "@/components/fc/Brand";
import { CloseIcon, PointsIcon } from "@/components/fc/icons";
import { F, Tag } from "@/components/fc/ui";
import { SKUS, claimableList, nextCopy, rewardAt, skuById, stimLabel, type Sku } from "@/lib/fc/data";
import { pageHead } from "@/lib/fc/head";
import { isUnder16, useDemo, useHydrated } from "@/lib/fc/store";

export const Route = createFileRoute("/claim/$points")({
  head: pageHead("Claim a reward", "Pick your cans and claim a 4Core reward. Your points stay where they are."),
  component: Claim,
});

type Step = "pick" | "check" | "done";

function Claim() {
  const ok = useHydrated();
  const { points: p } = Route.useParams();
  const at = Number(p);
  const s = useDemo();
  const router = useRouter();
  const nav = useNavigate();
  const [step, setStep] = useState<Step>("pick");
  const [pick, setPick] = useState<string | null>(null);
  const [mix, setMix] = useState<Record<string, number>>({});
  const [done, setDone] = useState<{ ref: string; slot?: number | undefined; label: string } | null>(null);

  if (!ok) return <FourSplash />;
  if (!s.onboarded) return <Navigate to="/onboarding" />;

  const reward = rewardAt(at, s.foundersClaimed);
  const available = claimableList(s.points, s.claimed, s.foundersClaimed).some((r) => r.at === at);
  const close = () => (window.history.length > 1 ? router.history.back() : nav({ to: "/rewards" }));
  const under16 = isUnder16(s.dob);
  const mixCount = Object.values(mix).reduce((a, b) => a + b, 0);
  const slot = s.foundersClaimed + 1;

  const label =
    reward.kind === "founders"
      ? "Founders Package, all 9 SKUs"
      : reward.kind === "sixpack"
        ? SKUS.filter((k) => mix[k.id]).map((k) => `${mix[k.id]}× ${k.name}`).join(", ")
        : pick
          ? `${skuById(pick).name}, ${stimLabel(skuById(pick).stim)}`
          : "";

  const confirm = () => {
    const ref = `4C-${at}-${s.name.split(" ").map((w) => w[0] ?? "").join("")}${String(25 + s.scans).padStart(3, "0")}`;
    const isF = reward.kind === "founders";
    s.claim(at, isF);
    setDone({ ref, slot: isF ? slot : undefined, label });
    setStep("done");
    toast.success("Reward claimed");
  };

  const canContinue = reward.kind === "founders" || (reward.kind === "sixpack" ? mixCount === 6 : !!pick);

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", position: "relative", overflow: "hidden" }}>
      <div style={{ background: "#000000", color: "#ffffff", padding: "0 clamp(20px, 4vw, 48px)", paddingTop: "env(safe-area-inset-top)", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1120, margin: "0 auto", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <span style={{ ...F.bebas, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <PointsIcon size={18} color="#9b5cff" />
            {at} point reward
          </span>
          <button onClick={close} aria-label="Close" style={{ height: 48, padding: "0 8px", border: 0, background: "transparent", color: "#d8d8d8", fontSize: 16, display: "inline-flex", alignItems: "center", gap: 6 }}><span>Close</span><CloseIcon size={18} /></button>
        </div>
      </div>
      <div style={{ padding: "clamp(20px, 4vw, 48px)", paddingBottom: "calc(clamp(20px, 4vw, 48px) + env(safe-area-inset-bottom))", position: "relative", zIndex: 1 }}>
        <div key={step} className="fc-page" style={{ maxWidth: 1120, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
          {!available && step !== "done" ? (
            <>
              <Title t="Not ready yet." sub={`This reward isn't available to claim right now. ${nextCopy(s.points, s.foundersClaimed)}`} />
              <button className="fc-btn" style={{ alignSelf: "flex-start" }} onClick={close}>Back</button>
            </>
          ) : step === "pick" ? (
            <>
              {reward.kind === "founders" && (
                <>
                  <div style={{ ...F.bebas, color: "var(--fc-accent-text)" }}>Founders Package · slot {slot} of 300</div>
                  <Title t="You're a founder." sub="You're one of the first 300. The full range, all 9 SKUs. The 3 launched cans ship now, the other 6 as each one launches." />
                </>
              )}
              {reward.kind === "sixpack" && <Title t="Build your 6-pack." sub="Founders slots are gone. Mix any 6 from the launched range." />}
              {reward.kind === "can" && <Title t="Choose your can." sub="Any SKU that has launched. More flavours and stim levels follow." />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 150px), 1fr))", gap: 12 }}>
                {SKUS.map((k) => (
                  <SkuCard
                    key={k.id}
                    k={k}
                    kind={reward.kind}
                    selected={pick === k.id}
                    blocked={under16 && k.stim !== "non"}
                    qty={mix[k.id] ?? 0}
                    onPick={() => setPick(k.id)}
                    onQty={(d) => setMix((m) => ({ ...m, [k.id]: Math.max(0, (m[k.id] ?? 0) + d) }))}
                    full={mixCount >= 6}
                  />
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", padding: "12px 0" }}>
                <div style={{ flex: "1 1 200px", fontSize: 16, color: "var(--fc-text-muted)" }}>
                  {reward.kind === "founders" ? `Slot ${slot} of 300 held for you.` : reward.kind === "sixpack" ? `${mixCount} of 6 picked` : pick ? `${skuById(pick).name} · ${stimLabel(skuById(pick).stim)}` : "Pick one can."}
                </div>
                <button className="fc-btn" disabled={!canContinue} onClick={() => setStep("check")}>Continue</button>
              </div>
            </>
          ) : step === "check" ? (
            <>
              <Title t="Check and claim." />
              <div style={{ background: "var(--fc-surface)", border: "1px solid var(--fc-border)", borderRadius: 14, padding: "8px 24px", maxWidth: 640 }}>
                <Row k="Reward" v={label} />
                <Row k="Deliver to" v={<>{s.name}<br />14 Mill Road<br />Cambridge CB1 2AD</>} extra={<span style={{ color: "var(--fc-accent-text)", fontWeight: 600, fontSize: 14 }}>Change</span>} />
              </div>
              <div style={{ fontSize: 16, color: "var(--fc-text-muted)", lineHeight: 1.5 }}>Your {s.points} points stay where they are. Free delivery, 3 to 5 working days.</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="fc-btn-secondary" onClick={() => setStep("pick")}>Back</button>
                <button className="fc-btn" onClick={confirm}>Claim reward</button>
              </div>
            </>
          ) : (
            done && (
              <>
                <div style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 13, color: "var(--fc-text-muted)" }}>ref {done.ref}</div>
                <div style={{ ...F.big, fontSize: "clamp(72px, 16vw, 140px)", color: "var(--fc-accent-text)" }}>Claimed.</div>
                <div style={{ fontSize: 17, lineHeight: 1.5 }}>
                  {done.slot ? `Founders Package · slot ${done.slot} of 300. ` : ""}
                  {done.label}. On its way in 3–5 working days.
                </div>
                <div style={{ fontSize: 16, color: "var(--fc-text-muted)" }}>{nextCopy(s.points, s.foundersClaimed)}</div>
                <button className="fc-btn" style={{ alignSelf: "flex-start" }} onClick={() => nav({ to: "/today" })}>Done</button>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function Title({ t, sub }: { t: string; sub?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ ...F.big, fontSize: "clamp(48px, 8vw, 80px)" }}>{t}</div>
      {sub && <div style={{ fontSize: 16, lineHeight: 1.5, color: "var(--fc-text-muted)", maxWidth: "56ch" }}>{sub}</div>}
    </div>
  );
}

function Row({ k, v, extra }: { k: string; v: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 16, padding: "16px 0", borderTop: k === "Reward" ? 0 : "1px solid var(--fc-border)", alignItems: "flex-start" }}>
      <span style={{ ...F.bebas, width: 110, flexShrink: 0 }}>{k}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.5 }}>{v}</span>
      {extra}
    </div>
  );
}

function SkuCard({ k, kind, selected, blocked, qty, onPick, onQty, full }: { k: Sku; kind: string; selected: boolean; blocked: boolean; qty: number; onPick: () => void; onQty: (d: number) => void; full: boolean }) {
  const off = kind !== "founders" && (!k.launched || blocked);
  const note = kind === "founders" ? (k.launched ? "ships now" : "ships at launch") : !k.launched ? "coming soon" : blocked ? "16+ only" : "";
  const inner = (
    <>
      <img alt="" src={k.img} style={{ height: 140, width: "auto", maxWidth: "100%", objectFit: "contain" }} />
      <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{k.name}</div>
        <Tag>{stimLabel(k.stim)}</Tag>
      </div>
      {note && <div style={{ ...F.sub, fontSize: 14, color: kind === "founders" && k.launched ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}>{note}</div>}
    </>
  );
  const base = { background: "var(--fc-surface)", color: "var(--fc-text)", border: selected ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: off ? 0.4 : 1, minWidth: 0 } as const;

  if (kind === "can")
    return (
      <button className="fc-select" disabled={off} aria-pressed={selected} aria-label={`${k.name} ${stimLabel(k.stim)}`} onClick={onPick} style={{ ...base, font: "inherit", color: "inherit" }}>
        {inner}
      </button>
    );
  return (
    <div style={{ ...base, border: kind === "sixpack" && qty ? "2px solid var(--fc-accent-text)" : base.border }}>
      {inner}
      {kind === "sixpack" && !off && (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button aria-label="Remove one" disabled={qty === 0} onClick={() => onQty(-1)} style={step}>−</button>
          <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 18, width: 16, textAlign: "center" }}>{qty}</span>
          <button aria-label="Add one" disabled={full} onClick={() => onQty(1)} style={step}>+</button>
        </div>
      )}
    </div>
  );
}
const step = { width: 44, height: 44, borderRadius: 8, border: "1px solid var(--fc-border-strong)", background: "var(--fc-surface)", color: "var(--fc-text)", fontSize: 20, lineHeight: 1 } as const;
