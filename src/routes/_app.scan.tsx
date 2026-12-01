import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PointsIcon } from "@/components/fc/icons";
import { CaffeineBar, Chip, F, PageHeader } from "@/components/fc/ui";
import { SKUS, caffeineState, rewardAt, skuById } from "@/lib/fc/data";
import { DEMO_BARCODE, lookupBarcode, nutrientsForItem, type FoodItem } from "@/lib/fc/foods";
import { pageHead } from "@/lib/fc/head";
import { MEALS, useCaffeine, useDemo, type MealType, type ScanResult } from "@/lib/fc/store";

type Phase = { k: "aim" } | { k: "checking"; sku: string; rescan: boolean } | { k: "result"; sku: string; r: ScanResult };
type ScanMode = "can" | "food";

export const Route = createFileRoute("/_app/scan")({
  validateSearch: (search): { mode?: ScanMode } => search["mode"] === "food" ? { mode: "food" } : {},
  head: pageHead("Scan", "Open a can and scan the code under the tab of your 4Core can to bank points."),
  component: Scan,
});

function Scan() {
  const nav = useNavigate();
  const search = Route.useSearch();
  const scan = useDemo((s) => s.scan);
  const logFood = useDemo((s) => s.logFood);
  const offline = useDemo((s) => s.offline);
  const points = useDemo((s) => s.points);
  const founders = useDemo((s) => s.foundersClaimed);
  const total = useCaffeine();
  const [mode, setMode] = useState<ScanMode>(search.mode ?? "can");
  const [phase, setPhase] = useState<Phase>({ k: "aim" });
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (phase.k !== "checking") return;
    const t = setTimeout(() => {
      const result = scan(phase.sku, phase.rescan);
      setPhase({ k: "result", sku: phase.sku, r: result });
      if (result.pts > 0) toast.success(`${result.pts} points banked`);
    }, 1100);
    return () => clearTimeout(t);
  }, [phase, scan]);

  const start = (sku: string, rescan = false) => setPhase({ k: "checking", sku, rescan });

  return (
    <>
      <PageHeader title="Scan" />
      <div className="fc-page" style={{ background: "#000000", color: "#ffffff", padding: "clamp(20px, 4vw, 48px)", minHeight: "calc(100dvh - 132px)" }}>
      <div style={{ width: "100%", maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, padding: 4, borderRadius: 10, background: "#141414", border: "1px solid rgba(255,255,255,0.14)" }}>
          {(
            [
              ["can", "4Core can"],
              ["food", "Food barcode"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => { setMode(m); setPhase({ k: "aim" }); }}
              style={{
                height: 44,
                borderRadius: 7,
                border: 0,
                background: mode === m ? "#5802ae" : "transparent",
                color: mode === m ? "#ffffff" : "#bfbfbf",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "food" && (
          <FoodBarcodeScanner
            offline={offline}
            onLog={(item, qty, meal) => {
              logFood(
                {
                  meal,
                  kind: "food",
                  name: item.name,
                  ...(item.brand ? { brand: item.brand } : {}),
                  servingLabel: item.servingLabel,
                  qty,
                  nutrients: nutrientsForItem(item, "serving", qty),
                  source: "barcode",
                },
                item,
              );
              toast.success("Food logged to Fuel");
            }}
            onDone={() => nav({ to: "/intake" })}
          />
        )}

        {mode === "can" && phase.k === "aim" && (
          <div key="aim" className="fc-page" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ ...F.bebas, color: "#b68cff" }}>Scan</div>
              <div style={{ ...F.big, fontSize: "clamp(48px, 10vw, 72px)" }}>Open the can.</div>
              <div style={{ fontSize: 16, color: "#e8e8e8" }}>Point at the code under the tab, on the inside of the lid.</div>
            </div>
            <div style={{ position: "relative", width: "100%", maxWidth: 340, aspectRatio: "1 / 1", margin: "0 auto", borderRadius: 14, background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 24, border: "2px solid #5802ae", borderRadius: 4, clipPath: "polygon(0 0, 22% 0, 22% 3px, 3px 3px, 3px 22%, 0 22%, 0 78%, 3px 78%, 3px calc(100% - 3px), 22% calc(100% - 3px), 22% 100%, 78% 100%, 78% calc(100% - 3px), calc(100% - 3px) calc(100% - 3px), calc(100% - 3px) 78%, 100% 78%, 100% 22%, calc(100% - 3px) 22%, calc(100% - 3px) 3px, 78% 3px, 78% 0, 100% 0, 100% 100%, 0 100%)" }} />
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, color: "#9e9e9e", fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", letterSpacing: "0.12em" }}>
                <span style={{ fontSize: 18 }}>7QK2 M9XF 4TJ8</span>
                <span style={{ fontSize: 13 }}>L2609 · 17.09.27</span>
              </div>
            </div>
            {manual ? (
              <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) start("citrus-high"); }} style={{ display: "flex", gap: 10 }}>
                <input aria-label="Can code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="7QK2 M9XF 4TJ8" style={{ flex: 1, minWidth: 0, height: 52, border: "1px solid rgba(255, 255, 255, 0.16)", borderRadius: 8, background: "#1a1a1a", color: "#ffffff", fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 16, padding: "0 14px" }} />
                <button type="submit" className="fc-btn" disabled={!code.trim()} style={{ padding: "0 20px" }}>Check</button>
              </form>
            ) : (
              <button onClick={() => setManual(true)} style={{ alignSelf: "center", height: 44, padding: "0 12px", border: 0, background: "transparent", color: "#bfbfbf", fontSize: 16 }}>
                Can't scan? Enter the code
              </button>
            )}
            <div style={{ border: "1px dashed rgba(255, 255, 255, 0.16)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ ...F.sub, color: "#d8d8d8" }}>Demo · tap a can</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {SKUS.filter((k) => k.launched).map((k) => (
                  <button key={k.id} aria-label={k.name} onClick={() => start(k.id)} style={{ flex: "1 1 72px", height: 112, border: "1px solid rgba(255, 255, 255, 0.16)", borderRadius: 8, background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center", padding: 8 }}>
                    <img alt="" src={k.img} style={{ height: "100%", width: "auto" }} />
                  </button>
                ))}
              </div>
              <button onClick={() => start("citrus-high", true)} style={{ height: 44, border: "1px solid rgba(255, 255, 255, 0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontSize: 14 }}>
                Re-scan a code already used
              </button>
            </div>
          </div>
        )}

        {mode === "can" && phase.k === "checking" && (
          <div key="chk" className="fc-page" style={{ minHeight: 420, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
            <svg width="120" height="132" viewBox="0 0 24 26" fill="none" aria-hidden>
              <path className="fc-hex" d="M12 1.5l9.5 5.5v12L12 24.5 2.5 19V7z" stroke="#5802ae" strokeWidth="1.2" strokeLinejoin="round" pathLength={60} />
              <path d="M13.2 6.5 8.5 14h3.3l-1 5.5 4.7-7.5h-3.3z" fill="#ffffff" />
            </svg>
            <div style={{ ...F.sub, color: "#d8d8d8" }}>Checking code…</div>
          </div>
        )}

        {mode === "can" && phase.k === "result" && <Result key="res" sku={phase.sku} r={phase.r} total={total} points={points} founders={founders} onAgain={() => setPhase({ k: "aim" })} onDone={() => nav({ to: "/today" })} onClaim={(at) => nav({ to: "/claim/$points", params: { points: String(at) } })} />}
      </div>
    </div>
    </>
  );
}

function FoodBarcodeScanner({
  offline,
  onLog,
  onDone,
}: {
  offline: boolean;
  onLog: (item: FoodItem, qty: number, meal: MealType) => void;
  onDone: () => void;
}) {
  const [barcode, setBarcode] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "found" | "not-found" | "logged">("idle");
  const [item, setItem] = useState<FoodItem | null>(null);
  const [source, setSource] = useState<"live" | "offline">("offline");
  const [qty, setQty] = useState(1);
  const [meal, setMeal] = useState<MealType>("snacks");
  const [camActive, setCamActive] = useState(false);
  const [camErr, setCamErr] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const runLookup = async (code: string) => {
    const clean = code.replace(/\D/g, "");
    if (!clean) return;
    setBarcode(clean);
    setStatus("loading");
    const res = await lookupBarcode(clean, offline);
    if (res.item) {
      setItem(res.item);
      setSource(res.source);
      setQty(1);
      setStatus("found");
    } else {
      setItem(null);
      setStatus("not-found");
    }
  };

  useEffect(() => {
    if (!camActive) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let raf = 0;

    async function startCam() {
      try {
        const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>> } }).BarcodeDetector;
        if (!Detector || !navigator.mediaDevices?.getUserMedia) {
          setCamErr("Camera barcode scanning is not supported in this browser. Enter a barcode below.");
          setCamActive(false);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            const val = found[0]?.rawValue;
            if (val) {
              setCamActive(false);
              void runLookup(val);
              return;
            }
          } catch {
            // ignore single-frame decode errors
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setCamErr("Could not access camera. Enter a barcode below or try the demo barcode.");
        setCamActive(false);
      }
    }
    void startCam();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camActive]);

  if (status === "logged" && item) {
    return (
      <div className="fc-page" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ ...F.bebas, color: "#b68cff" }}>Logged to Fuel</div>
        <div style={{ ...F.big, fontSize: "clamp(48px, 12vw, 72px)" }}>{item.name}</div>
        <div style={{ fontSize: 16, color: "#e8e8e8" }}>Added to your daily log. Food scans track macros and earn 0 points.</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button onClick={() => { setStatus("idle"); setItem(null); setBarcode(""); }} style={{ height: 52, border: "1px solid rgba(255,255,255,0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontWeight: 700, fontSize: 16 }}>
            Scan another
          </button>
          <button className="fc-btn" onClick={onDone} style={{ padding: 0 }}>
            Open Fuel
          </button>
        </div>
      </div>
    );
  }

  if (status === "found" && item) {
    const preview = nutrientsForItem(item, "serving", qty);
    return (
      <div className="fc-page" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <span style={{ ...F.bebas, color: "#b68cff" }}>Product found</span>
          <Chip color="#bfbfbf">{source === "live" ? "Open Food Facts UK" : "UK database"}</Chip>
        </div>
        <div style={{ ...F.big, fontSize: "clamp(40px, 10vw, 60px)" }}>{item.name}</div>
        <div style={{ ...F.sub, color: "#d8d8d8" }}>
          {item.brand ? `${item.brand} · ` : ""}{item.servingLabel} · 0 pts
        </div>
        <div style={{ background: "var(--fc-surface)", color: "var(--fc-text)", border: "1px solid var(--fc-border)", borderRadius: 14, padding: 18, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, textAlign: "center" }}>
          {[
            ["Kcal", String(preview.kcal)],
            ["Protein", `${preview.protein}g`],
            ["Carbs", `${preview.carbs}g`],
            ["Fat", `${preview.fat}g`],
          ].map(([l, v]) => (
            <div key={l}>
              <div style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{l}</div>
              <div style={{ fontWeight: 800, fontSize: 18, marginTop: 2 }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span style={{ ...F.bebas, color: "#bfbfbf" }}>Servings</span>
          <div style={{ display: "flex", gap: 8 }}>
            {[0.5, 1, 1.5, 2].map((q) => (
              <button key={q} aria-pressed={qty === q} onClick={() => setQty(q)} style={{ height: 48, padding: "0 14px", borderRadius: 8, border: qty === q ? "2px solid #b68cff" : "1px solid rgba(255,255,255,0.2)", background: qty === q ? "#1a0a2e" : "transparent", color: "#ffffff", fontWeight: 600 }}>
                {q}x
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {MEALS.map((m) => (
            <button key={m.id} aria-pressed={meal === m.id} onClick={() => setMeal(m.id)} style={{ fontFamily: "var(--fc-font-body)", fontWeight: 600, fontSize: 14, minHeight: 44, padding: "8px 14px", borderRadius: 999, border: meal === m.id ? "1px solid #b68cff" : "1px solid rgba(255,255,255,0.2)", background: meal === m.id ? "#5802ae" : "transparent", color: "#ffffff" }}>
              {m.label.toLowerCase()}
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button onClick={() => { setStatus("idle"); setItem(null); }} style={{ height: 52, border: "1px solid rgba(255,255,255,0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontWeight: 700, fontSize: 16 }}>
            Cancel
          </button>
          <button className="fc-btn" style={{ padding: 0 }} onClick={() => { onLog(item, qty, meal); setStatus("logged"); }}>
            Add to Fuel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fc-page" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ ...F.bebas, color: "#b68cff" }}>Food barcode</div>
        <div style={{ ...F.big, fontSize: "clamp(48px, 10vw, 72px)" }}>Scan any pack.</div>
        <div style={{ fontSize: 16, color: "#e8e8e8" }}>Log UK groceries straight into Fuel. Food scans never earn points.</div>
      </div>

      <div style={{ position: "relative", width: "100%", maxWidth: 340, aspectRatio: "4 / 3", margin: "0 auto", borderRadius: 14, background: "#0a0a0a", border: "1px solid rgba(255,255,255,0.14)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", gap: 12 }}>
        {camActive ? (
          <video ref={videoRef} playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <>
            <div style={{ ...F.ocr, color: "#bfbfbf" }}>EAN / UPC barcode</div>
            <button className="fc-btn" style={{ height: 44, padding: "0 20px", fontSize: 14 }} onClick={() => { setCamErr(""); setCamActive(true); }}>
              Start camera
            </button>
          </>
        )}
      </div>
      {camErr && <div style={{ fontSize: 14, color: "#ffb080", textAlign: "center" }}>{camErr}</div>}

      <form onSubmit={(e) => { e.preventDefault(); void runLookup(barcode); }} style={{ display: "flex", gap: 10 }}>
        <input
          aria-label="Food barcode"
          inputMode="numeric"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ""))}
          placeholder="5000159484695"
          style={{ flex: 1, minWidth: 0, height: 52, border: "1px solid rgba(255, 255, 255, 0.16)", borderRadius: 8, background: "#1a1a1a", color: "#ffffff", fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 16, padding: "0 14px" }}
        />
        <button type="submit" className="fc-btn" disabled={!barcode.trim() || status === "loading"} style={{ padding: "0 20px" }}>
          {status === "loading" ? "..." : "Look up"}
        </button>
      </form>

      {status === "not-found" && (
        <div style={{ fontSize: 14, color: "#ef6003" }}>No product found for {barcode}. Try another barcode or search in Fuel.</div>
      )}

      <div style={{ border: "1px dashed rgba(255,255,255,0.16)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ ...F.sub, color: "#d8d8d8" }}>Demo · test a UK barcode</div>
        <button
          onClick={() => void runLookup(DEMO_BARCODE)}
          disabled={status === "loading"}
          style={{ height: 44, border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8, background: "transparent", color: "#ffffff", fontSize: 14, fontWeight: 600 }}
        >
          Try a demo barcode ({DEMO_BARCODE})
        </button>
      </div>
    </div>
  );
}

function Result({ sku, r, total, points, founders, onAgain, onDone, onClaim }: { sku: string; r: ScanResult; total: number; points: number; founders: number; onAgain: () => void; onDone: () => void; onClaim: (at: number) => void }) {
  const k = skuById(sku);
  const st = caffeineState(total);
  return (
    <div className="fc-page" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
        <img alt="" src={k.img} style={{ height: 140, width: "auto", flexShrink: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <div style={{ ...F.bebas, color: "#b68cff" }}>{k.name} · {k.stim}-stim</div>
          <div style={{ ...F.big, fontSize: "clamp(64px, 16vw, 96px)", color: r.pts ? "#ffffff" : "#bfbfbf" }}>+{r.pts} pts</div>
          {r.queued && <Chip color="#bfbfbf" style={{ alignSelf: "flex-start" }}>queued · checks when online</Chip>}
        </div>
      </div>
      <div style={{ fontSize: 17, lineHeight: 1.5, color: "#e8e8e8" }}>{r.msg}</div>
      <div style={{ ...F.ocr, color: "#bfbfbf", display: "inline-flex", alignItems: "center", gap: 6 }}>
        <PointsIcon size={15} color="#bfbfbf" />
        {points} lifetime points
      </div>
      {r.unlocked && (
        <div style={{ background: "#5802ae", borderRadius: 14, padding: "20px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 24px" }}>
          <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={F.bebas}>Unlocked · {r.unlocked} points</div>
            <div style={{ ...F.big, fontSize: 32, lineHeight: 0.95 }}>{rewardAt(r.unlocked, founders).title}</div>
          </div>
          {rewardAt(r.unlocked, founders).kind === "raffle" ? (
            <Chip color="#ffffff" border="rgba(255,255,255,0.6)">Entered</Chip>
          ) : (
            <button className="fc-btn-light" style={{ padding: "0 24px" }} onClick={() => onClaim(r.unlocked!)}>Claim</button>
          )}
        </div>
      )}
      <div style={{ background: "var(--fc-surface)", color: "var(--fc-text)", border: "1px solid var(--fc-border)", borderRadius: 14, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span style={F.bebas}>Caffeine today</span>
          <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 13 }}>{total} / 400mg</span>
        </div>
        <CaffeineBar total={total} />
        {total >= 300 ? (
          <div style={{ background: st.color, color: "#ffffff", borderRadius: 8, padding: "10px 12px", fontSize: 16, lineHeight: 1.5 }}>{st.msg}</div>
        ) : (
          <div style={{ fontSize: 16, lineHeight: 1.5 }}>{st.msg}</div>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <button onClick={onAgain} style={{ height: 52, border: "1px solid rgba(255, 255, 255, 0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontFamily: "var(--fc-font-body)", fontWeight: 700, fontSize: 16 }}>Scan another</button>
        <button className="fc-btn" onClick={onDone} style={{ padding: 0 }}>Done</button>
      </div>
    </div>
  );
}
