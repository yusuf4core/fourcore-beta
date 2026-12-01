import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType, NotFoundException } from "@zxing/library";
import { toast } from "sonner";
import { Chip, F, PageHeader } from "@/components/fc/ui";
import { lookupBarcode, nutrientsForItem, type FoodItem } from "@/lib/fc/foods";
import { pageHead } from "@/lib/fc/head";
import { MEALS, useDemo, type MealType } from "@/lib/fc/store";

export const Route = createFileRoute("/_authenticated/_app/scan")({
  validateSearch: (search): { mode?: "food" } => search["mode"] === "food" ? { mode: "food" } : {},
  head: pageHead("Food barcode scanner", "Scan a grocery barcode with your phone camera and log real nutrition in 4Core Fuel."),
  component: Scan,
});

function Scan() {
  const navigate = useNavigate();
  const logFood = useDemo((state) => state.logFood);
  const offline = useDemo((state) => state.offline);
  return (
    <>
      <PageHeader title="Food scanner" />
      <div className="fc-page" style={{ background: "#000000", color: "#ffffff", padding: "clamp(20px, 4vw, 48px)", minHeight: "calc(100dvh - 132px)" }}>
        <FoodBarcodeScanner
          offline={offline}
          onLog={(item, qty, meal) => {
            logFood({
              meal,
              kind: "food",
              name: item.name,
              ...(item.brand ? { brand: item.brand } : {}),
              servingLabel: item.servingLabel,
              qty,
              nutrients: nutrientsForItem(item, "serving", qty),
              source: "barcode",
            }, item);
            toast.success("Food logged to Fuel");
          }}
          onDone={() => navigate({ to: "/intake" })}
        />
      </div>
    </>
  );
}

function FoodBarcodeScanner({ offline, onLog, onDone }: { offline: boolean; onLog: (item: FoodItem, qty: number, meal: MealType) => void; onDone: () => void }) {
  const [barcode, setBarcode] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "found" | "not-found" | "logged">("idle");
  const [item, setItem] = useState<FoodItem | null>(null);
  const [source, setSource] = useState<"live" | "offline">("offline");
  const [qty, setQty] = useState(1);
  const [meal, setMeal] = useState<MealType>("snacks");
  const [camActive, setCamActive] = useState(false);
  const [camErr, setCamErr] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lookingUpRef = useRef(false);

  const runLookup = async (value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean || lookingUpRef.current) return;
    lookingUpRef.current = true;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCamActive(false);
    setBarcode(clean);
    setStatus("loading");
    try {
      const result = await lookupBarcode(clean, offline);
      if (result.item) {
        setItem(result.item);
        setSource(result.source);
        setQty(1);
        setStatus("found");
      } else {
        setItem(null);
        setStatus("not-found");
      }
    } catch {
      setItem(null);
      setStatus("not-found");
    } finally {
      lookingUpRef.current = false;
    }
  };

  useEffect(() => {
    if (!camActive) return;
    let cancelled = false;
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128]);
    hints.set(DecodeHintType.TRY_HARDER, true);
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120, delayBetweenScanSuccess: 1000 });
    reader.decodeFromConstraints(
      { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      videoRef.current ?? undefined,
      (result, error, controls) => {
        controlsRef.current = controls;
        if (result && !cancelled) void runLookup(result.getText());
        if (error && !(error instanceof NotFoundException) && !cancelled) {
          // Camera frames can fail while a barcode moves into focus. Keep scanning.
        }
      },
    ).then((controls) => {
      if (cancelled) controls.stop();
      else controlsRef.current = controls;
    }).catch(() => {
      if (!cancelled) {
        setCamErr("Camera access did not start. Allow camera permission in your browser, or enter the barcode below.");
        setCamActive(false);
      }
    });
    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
      const stream = videoRef.current?.srcObject;
      if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [camActive]);

  if (status === "logged" && item) {
    return <div className="fc-page" style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}><div style={{ ...F.bebas, color: "#b68cff" }}>Logged to Fuel</div><div style={{ ...F.big, fontSize: "clamp(48px, 12vw, 72px)" }}>{item.name}</div><div style={{ fontSize: 16, color: "#e8e8e8" }}>Added to your daily log.</div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}><button onClick={() => { setStatus("idle"); setItem(null); setBarcode(""); }} style={{ height: 52, border: "1px solid rgba(255,255,255,0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontWeight: 700, fontSize: 16 }}>Scan another</button><button className="fc-btn" onClick={onDone} style={{ padding: 0 }}>Open Fuel</button></div></div>;
  }

  if (status === "found" && item) {
    const preview = nutrientsForItem(item, "serving", qty);
    return (
      <div className="fc-page" style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><span style={{ ...F.bebas, color: "#b68cff" }}>Product found</span><Chip color="#bfbfbf">{source === "live" ? "Open Food Facts" : "UK food database"}</Chip></div>
        <div style={{ ...F.big, fontSize: "clamp(40px, 10vw, 60px)" }}>{item.name}</div>
        <div style={{ ...F.sub, color: "#d8d8d8" }}>{item.brand ? `${item.brand} · ` : ""}{item.servingLabel}</div>
        <div style={{ background: "var(--fc-surface)", color: "var(--fc-text)", border: "1px solid var(--fc-border)", borderRadius: 14, padding: 18, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, textAlign: "center" }}>{[["Kcal", String(preview.kcal)], ["Protein", `${preview.protein}g`], ["Carbs", `${preview.carbs}g`], ["Fat", `${preview.fat}g`]].map(([label, value]) => <div key={label}><div style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{label}</div><div style={{ fontWeight: 800, fontSize: 18, marginTop: 2 }}>{value}</div></div>)}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><span style={{ ...F.bebas, color: "#bfbfbf" }}>Servings</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{[0.5, 1, 1.5, 2].map((amount) => <button key={amount} aria-pressed={qty === amount} onClick={() => setQty(amount)} style={{ height: 48, padding: "0 14px", borderRadius: 8, border: qty === amount ? "2px solid #b68cff" : "1px solid rgba(255,255,255,0.2)", background: qty === amount ? "#1a0a2e" : "transparent", color: "#ffffff", fontWeight: 600 }}>{amount}x</button>)}</div></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{MEALS.map((option) => <button key={option.id} aria-pressed={meal === option.id} onClick={() => setMeal(option.id)} style={{ fontFamily: "var(--fc-font-body)", fontWeight: 600, fontSize: 14, minHeight: 44, padding: "8px 14px", borderRadius: 999, border: meal === option.id ? "1px solid #b68cff" : "1px solid rgba(255,255,255,0.2)", background: meal === option.id ? "#5802ae" : "transparent", color: "#ffffff" }}>{option.label.toLowerCase()}</button>)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}><button onClick={() => { setStatus("idle"); setItem(null); }} style={{ height: 52, border: "1px solid rgba(255,255,255,0.16)", borderRadius: 8, background: "transparent", color: "#ffffff", fontWeight: 700, fontSize: 16 }}>Cancel</button><button className="fc-btn" style={{ padding: 0 }} onClick={() => { onLog(item, qty, meal); setStatus("logged"); }}>Add to Fuel</button></div>
      </div>
    );
  }

  return (
    <div className="fc-page" style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      <div><div style={{ ...F.bebas, color: "#b68cff" }}>Food barcode</div><div style={{ ...F.big, fontSize: "clamp(48px, 10vw, 72px)" }}>Scan any pack.</div><div style={{ fontSize: 16, color: "#e8e8e8" }}>Use your phone camera, or type the numbers under the barcode.</div></div>
      <div style={{ position: "relative", width: "100%", maxWidth: 340, aspectRatio: "4 / 3", margin: "0 auto", borderRadius: 14, background: "#0a0a0a", border: "1px solid rgba(255,255,255,0.14)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", gap: 12 }}>
        <video ref={videoRef} playsInline muted autoPlay style={{ width: "100%", height: "100%", objectFit: "cover", display: camActive ? "block" : "none" }} />
        {!camActive && <><div style={{ ...F.ocr, color: "#bfbfbf" }}>EAN / UPC barcode</div><button className="fc-btn" style={{ height: 44, padding: "0 20px", fontSize: 14 }} onClick={() => { setCamErr(""); setCamActive(true); }}>Start camera</button></>}
      </div>
      {camActive && <button className="fc-btn-light" onClick={() => { controlsRef.current?.stop(); setCamActive(false); }}>Stop camera</button>}
      {camErr && <div style={{ fontSize: 14, color: "#ffb080", textAlign: "center" }}>{camErr}</div>}
      <form onSubmit={(event) => { event.preventDefault(); void runLookup(barcode); }} style={{ display: "flex", gap: 10 }}>
        <input aria-label="Food barcode" inputMode="numeric" value={barcode} onChange={(event) => setBarcode(event.target.value.replace(/\D/g, ""))} placeholder="Numbers under the barcode" style={{ flex: 1, minWidth: 0, height: 52, border: "1px solid rgba(255,255,255,0.16)", borderRadius: 8, background: "#1a1a1a", color: "#ffffff", fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 16, padding: "0 14px" }} />
        <button type="submit" className="fc-btn" disabled={!barcode.trim() || status === "loading"} style={{ padding: "0 20px" }}>{status === "loading" ? "Looking…" : "Look up"}</button>
      </form>
      {status === "not-found" && <div style={{ fontSize: 14, color: "#ffb080" }}>No product found for {barcode}. Check the numbers or add the food manually in Fuel.<button className="fc-btn-light" style={{ marginLeft: 8, minHeight: 44 }} onClick={onDone}>Open Fuel</button></div>}
      <p style={{ ...F.sub, color: "#bfbfbf", margin: 0 }}>Product nutrition comes from Open Food Facts when available. Check the pack if you have allergies or need exact values.</p>
    </div>
  );
}
