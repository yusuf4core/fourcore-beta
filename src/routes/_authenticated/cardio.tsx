import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import "../../designs/4core-styles.css";
import { ComingSoonInfo } from "@/components/fc/ComingSoon";
import { BackIcon } from "@/components/fc/icons";
import { RouteMap } from "@/components/fc/RouteMap";
import { NiceWorkScreen } from "@/components/fc/share/NiceWorkScreen";
import { F, Sheet, card } from "@/components/fc/ui";
import {
  CARDIO_KINDS, EFFORTS, acceptFix, buildIntervalPlan, cardioKindMeta, cardioPrs, effortFromRpe, elapsedMs, formatDuration, intervalStateAt,
  miToKm, newTimer, paceOrSpeedLabel, parseCardioTarget, pauseTimer, routeDistanceKm, startTimer,
  type CardioData, type CardioKind, type CardioTimer, type Effort, type IntervalPlanInput, type LatLng,
} from "@/lib/fc/cardio";
import { todayKey } from "@/lib/fc/data";
import { pageHead } from "@/lib/fc/head";
import { useDemo, useHydrated } from "@/lib/fc/store";
import { playSoftChime } from "@/lib/fc/workout-session";

type Search = { kind?: CardioKind; target?: string; title?: string; dayId?: string; outdoor?: boolean };

export const Route = createFileRoute("/_authenticated/cardio")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (search["outdoor"] !== undefined) out.outdoor = search["outdoor"] === true || search["outdoor"] === "true";
    const kind = search["kind"];
    if (typeof kind === "string" && CARDIO_KINDS.some((k) => k.id === kind)) out.kind = kind as CardioKind;
    if (typeof search["target"] === "string") out.target = search["target"].slice(0, 80);
    if (typeof search["title"] === "string") out.title = search["title"].slice(0, 80);
    if (typeof search["dayId"] === "string") out.dayId = search["dayId"].slice(0, 80);
    return out;
  },
  head: pageHead("Cardio", "Time, distance, pace and intervals for runs, rides, rows and more."),
  component: CardioTracker,
});

const STORAGE_KEY = "fc-cardio-active";
type Saved = { kind: CardioKind; timer: CardioTimer; route: LatLng[]; distanceInput: string; gps: boolean; intervals: IntervalPlanInput; title: string; dayId: string | null };

function beep(freq = 880, ms = 180) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
    osc.onended = () => void ctx.close();
  } catch { /* sound is optional */ }
}

function CardioTracker() {
  const search = Route.useSearch();
  const nav = useNavigate();
  const hydrated = useHydrated();
  const s = useDemo();
  const units = s.profile.units;
  const simple = !s.advancedStats;
  const target = useMemo(() => parseCardioTarget(search.target ?? search.title ?? ""), [search.target, search.title]);

  const initial = useMemo<Saved>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as Saved;
      } catch { /* ignore */ }
    }
    const kind: CardioKind = search.kind ?? (target.intervals ? "intervals" : "run");
    return {
      kind,
      timer: newTimer(),
      route: [],
      distanceInput: "",
      gps: false,
      intervals: target.intervals ? { workSec: target.intervals.workSec, restSec: target.intervals.restSec, rounds: target.intervals.rounds } : { workSec: 60, restSec: 60, rounds: 8 },
      title: search.title ?? cardioKindMeta(kind).label,
      dayId: search.dayId ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [kind, setKind] = useState<CardioKind>(initial.kind);
  const [timer, setTimer] = useState<CardioTimer>(initial.timer);
  const [route, setRoute] = useState<LatLng[]>(initial.route);
  const [distanceInput, setDistanceInput] = useState(initial.distanceInput);
  const [gps, setGps] = useState(false);
  const [outdoor, setOutdoor] = useState(search.outdoor ?? true);
  const [gpsPrimer, setGpsPrimer] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [intervals, setIntervals] = useState<IntervalPlanInput>(initial.intervals);
  const [title, setTitle] = useState(initial.title);
  const [avgHr, setAvgHr] = useState("");
  const [effort, setEffort] = useState<Effort | null>(null);
  const [rpe, setRpe] = useState(6);
  const [now, setNow] = useState(() => Date.now());
  const [finished, setFinished] = useState<{ id: string; prs: string[]; xp: number } | null>(null);
  const lastFix = useRef<{ p: LatLng; t: number } | null>(null);
  const watchId = useRef<number | null>(null);
  const lastPhase = useRef<number>(-1);
  const meta = cardioKindMeta(kind);
  const isIntervals = kind === "intervals" || kind === "hiit";

  // Persist so a reload or locked phone resumes with true elapsed time.
  useEffect(() => {
    if (finished) return;
    const saved: Saved = { kind, timer, route, distanceInput, gps, intervals, title, dayId: initial.dayId };
    if (timer.accumulatedMs > 0 || timer.running) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [kind, timer, route, distanceInput, gps, intervals, title, finished, initial.dayId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    const onVis = () => setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  // Keep the screen on while tracking, where the browser allows it.
  useEffect(() => {
    if (!timer.running) return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav2 = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav2.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => undefined);
    return () => { void lock?.release().catch(() => undefined); };
  }, [timer.running]);

  const elapsedSec = Math.floor(elapsedMs(timer, now) / 1000);
  const gpsKm = routeDistanceKm(route);
  const typedKm = (() => {
    const v = parseFloat(distanceInput.replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) return null;
    return units === "imperial" ? miToKm(v) : v;
  })();
  const distanceKm = gps && gpsKm > 0 ? gpsKm : typedKm;

  const plan = useMemo(() => buildIntervalPlan(intervals), [intervals]);
  const iv = isIntervals ? intervalStateAt(plan, elapsedSec) : null;

  useEffect(() => {
    if (!iv || !timer.running) return;
    if (iv.index !== lastPhase.current) {
      if (lastPhase.current !== -1) {
        if (s.workoutSound) { if (iv.done) playSoftChime(true); else beep(iv.phase?.kind === "work" ? 990 : 660); }
        navigator.vibrate?.(iv.done ? [200, 80, 200] : 150);
      }
      lastPhase.current = iv.index;
    }
    if (iv.done) setTimer((t) => pauseTimer(t, Date.now()));
    else if (iv.remainingSec <= 3 && iv.remainingSec > 0 && s.workoutSound) {
      // short countdown pips in the final 3 seconds
      const key = `${iv.index}-${iv.remainingSec}`;
      if ((window as unknown as { __fcPip?: string }).__fcPip !== key) {
        (window as unknown as { __fcPip?: string }).__fcPip = key;
        beep(520, 90);
      }
    }
  }, [iv?.index, iv?.done, iv?.remainingSec, timer.running, s.workoutSound]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopGps = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  }, []);

  const startGps = useCallback(() => {
    if (!("geolocation" in navigator)) { setGpsError("This browser can't share your location."); return; }
    setGpsError("");
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const p: LatLng = [pos.coords.latitude, pos.coords.longitude];
        const t = pos.timestamp;
        const prev = lastFix.current;
        if (acceptFix(prev?.p ?? null, p, pos.coords.accuracy, prev ? (t - prev.t) / 1000 : 1, kind === "cycle" ? 25 : 12)) {
          lastFix.current = { p, t };
          setRoute((r) => (useTimerRunning.current ? [...r, p] : r.length === 0 ? [p] : r));
        }
      },
      (err) => {
        setGpsError(err.code === err.PERMISSION_DENIED ? "Location is off for 4Core. Turn it on in your browser settings, or enter distance by hand." : "Can't get a GPS signal yet. Stay outside with a clear view of the sky.");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
    setGps(true);
  }, [kind]);
  const useTimerRunning = useRef(timer.running);
  useTimerRunning.current = timer.running;

  useEffect(() => {
    // Restoring a timer never requests location automatically. Tap GPS to opt in again.
    return () => stopGps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const finish = () => {
    const finalTimer = pauseTimer(timer, Date.now());
    const durationSec = Math.floor(elapsedMs(finalTimer, Date.now()) / 1000);
    if (durationSec < 10) { toast("Track at least a few seconds before finishing."); return; }
    stopGps();
    const cardio: CardioData = {
      kind,
      durationSec,
      distanceKm: distanceKm ? Math.round(distanceKm * 1000) / 1000 : null,
      avgHr: avgHr ? Math.max(30, Math.min(240, Math.round(Number(avgHr)))) || null : null,
      effort: simple ? effort : effortFromRpe(rpe),
      rpe: simple ? (effort ? EFFORTS.find((e) => e.id === effort)?.rpe ?? null : null) : rpe,
      outdoor,
      gps: gps && route.length > 1,
      ...(gps && route.length > 1 ? { route: route.length > 600 ? route.filter((_, i) => i % Math.ceil(route.length / 600) === 0) : route } : {}),
      ...(isIntervals ? { intervals } : {}),
    };
    const prs = cardioPrs(s.workoutLog, cardio);
    const xpBefore = s.game.xp;
    s.logWorkout({
      date: todayKey(),
      week: s.programmeWeek,
      programmeId: initial.dayId ? s.programmeId : "cardio",
      dayId: initial.dayId ?? `cardio-${kind}`,
      title: title.trim() || meta.label,
      durationMin: Math.max(1, Math.round(durationSec / 60)),
      volumeKg: 0,
      prs,
      exercises: [],
      cardio,
    });
    window.localStorage.removeItem(STORAGE_KEY);
    const st = useDemo.getState();
    const entry = st.workoutLog[st.workoutLog.length - 1];
    setTimer(finalTimer);
    setFinished({ id: entry?.id ?? "", prs, xp: Math.max(0, st.game.xp - xpBefore) });
  };

  const discard = () => {
    stopGps();
    window.localStorage.removeItem(STORAGE_KEY);
    void nav({ to: "/train" });
  };

  if (finished) {
    const entry = s.workoutLog.find((w) => w.id === finished.id);
    if (entry) return <NiceWorkScreen entry={entry} xpEarned={finished.xp} prs={finished.prs} onDone={() => void nav({ to: "/today" })} />;
  }

  const started = timer.running || timer.accumulatedMs > 0;
  const unitLabel = units === "imperial" ? "mi" : "km";
  const input = { minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16, width: "100%" } as const;

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", minHeight: "100dvh", paddingBottom: 32 }}>
      <header style={{ background: "#000000", color: "#ffffff", padding: "10px clamp(12px,3vw,28px)", paddingTop: "max(10px, env(safe-area-inset-top))", position: "sticky", top: 0, zIndex: 25 }}>
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", alignItems: "center", gap: 6 }}>
          <button type="button" aria-label="Leave cardio" onClick={() => void nav({ to: "/train" })} style={{ width: 44, height: 44, marginLeft: -8, border: 0, borderRadius: 999, background: "transparent", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <BackIcon size={22} color="#ffffff" />
          </button>
          <h1 style={{ ...F.title, fontSize: 20, margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title || meta.label}</h1>
        </div>
      </header>

      <main style={{ maxWidth: 560, margin: "0 auto", padding: "16px clamp(16px,4vw,24px)", display: "flex", flexDirection: "column", gap: 16 }}>
        {!started && (
          <div role="radiogroup" aria-label="Activity" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {CARDIO_KINDS.map((k) => (
              <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => { setKind(k.id); if (!search.title) setTitle(k.label); if (!k.gps) { stopGps(); setGps(false); } }}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: `1px solid ${kind === k.id ? "var(--fc-accent)" : "var(--fc-border-strong)"}`, background: kind === k.id ? "var(--fc-accent)" : "transparent", color: kind === k.id ? "#ffffff" : "var(--fc-text)", fontSize: 14, fontWeight: 600 }}>
                {k.label}
              </button>
            ))}
          </div>
        )}

        {!started && <div className="fc-seg-track" role="radiogroup" aria-label="Indoor or outdoor"><button className="fc-seg-btn" role="radio" aria-checked={!outdoor} onClick={() => { stopGps(); setGps(false); setOutdoor(false); }}>Indoor</button><button className="fc-seg-btn" role="radio" aria-checked={outdoor} onClick={() => setOutdoor(true)}>Outdoor</button></div>}
        <section style={{ ...card, alignItems: "center", textAlign: "center", gap: 6 }} aria-live="off">
          {iv && iv.phase && started && (
            <div style={{ ...F.label, color: iv.phase.kind === "work" ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}>
              {iv.phase.kind === "work" ? "Work" : "Rest"} · round {iv.phase.round} of {intervals.rounds} · {iv.remainingSec}s
            </div>
          )}
          {iv?.done && <div style={{ ...F.label, color: "var(--fc-accent-text)" }}>All rounds done</div>}
          <div data-testid="cardio-elapsed" style={{ ...F.hero, fontSize: "clamp(64px, 20vw, 96px)", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{formatDuration(elapsedSec)}</div>
          <div style={{ display: "flex", gap: 24, justifyContent: "center", marginTop: 6 }}>
            {meta.distance && <div><div style={F.sub}>Distance</div><strong style={{ fontSize: 22, fontVariantNumeric: "tabular-nums" }}>{distanceKm ? (units === "imperial" ? (distanceKm / 1.609344).toFixed(2) : distanceKm.toFixed(2)) : "0.00"} {unitLabel}</strong></div>}
            {meta.distance && <div><div style={F.sub}>{kind === "cycle" ? "Speed" : "Pace"}</div><strong style={{ fontSize: 22, fontVariantNumeric: "tabular-nums" }}>{paceOrSpeedLabel(kind, elapsedSec, distanceKm, units)}</strong></div>}
          </div>
          <div style={{ display: "flex", gap: 10, width: "100%", marginTop: 12 }}>
            {!timer.running ? (
              <button type="button" className="fc-btn" style={{ flex: 1, height: 64, fontSize: 18 }} onClick={() => { lastPhase.current = -1; setTimer((t) => startTimer(t, Date.now())); }}>{started ? "Resume" : "Start"}</button>
            ) : (
              <button type="button" className="fc-btn-secondary" style={{ flex: 1, height: 64, fontSize: 18 }} onClick={() => setTimer((t) => pauseTimer(t, Date.now()))}>Pause</button>
            )}
            {started && <button type="button" className="fc-btn-light" style={{ flex: 1, height: 64, fontSize: 18, border: "1px solid var(--fc-border-strong)" }} onClick={finish}>Finish</button>}
          </div>
          {started && !timer.running && <button type="button" onClick={discard} style={{ border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 14, textDecoration: "underline" }}>Discard session</button>}
        </section>

        {isIntervals && !started && (
          <section style={card} aria-label="Interval set-up">
            <strong style={{ fontSize: 16 }}>Intervals</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Work (sec)</span><input inputMode="numeric" style={input} value={intervals.workSec} onChange={(e) => setIntervals((v) => ({ ...v, workSec: Math.max(5, Number(e.target.value.replace(/\D/g, "")) || 0) }))} /></label>
              <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Rest (sec)</span><input inputMode="numeric" style={input} value={intervals.restSec} onChange={(e) => setIntervals((v) => ({ ...v, restSec: Number(e.target.value.replace(/\D/g, "")) || 0 }))} /></label>
              <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Rounds</span><input inputMode="numeric" style={input} value={intervals.rounds} onChange={(e) => setIntervals((v) => ({ ...v, rounds: Math.max(1, Math.min(50, Number(e.target.value.replace(/\D/g, "")) || 1)) }))} /></label>
            </div>
            <span style={F.sub}>Beeps play when sound is on in Training settings. Phones that support it vibrate too.</span>
          </section>
        )}

        {meta.gps && outdoor && (
          <section style={card} aria-label="GPS">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <strong style={{ fontSize: 16, flex: 1 }}>Track with GPS</strong>
              <ComingSoonInfo title="GPS in the web beta" detail="In the web beta, keep 4Core open with the screen on while you track. Background tracking with the screen locked comes with the iOS and Android apps." platform="the iOS and Android apps" label="About GPS tracking" />
            </div>
            {gps ? (
              <>
                <RouteMap points={route} />
                <span style={F.sub}>{route.length < 2 ? "Waiting for a GPS signal…" : `${route.length} points recorded. Keep the screen on.`}</span>
                <button type="button" className="fc-btn-secondary" onClick={() => { stopGps(); setGps(false); }}>Stop GPS</button>
              </>
            ) : (
              <button type="button" className="fc-btn-secondary" onClick={() => setGpsPrimer(true)}>Track with GPS</button>
            )}
            {gpsError && <p role="alert" style={{ ...F.sub, color: "var(--fc-danger)", margin: 0 }}>{gpsError}</p>}
          </section>
        )}

        <section style={card} aria-label="Session details">
          <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Session name</span><input style={input} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></label>
          {meta.distance && !(gps && gpsKm > 0) && (
            <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Distance ({unitLabel}, optional)</span><input inputMode="decimal" style={input} placeholder={target.distanceKm ? `Target ${target.distanceKm} km` : "0.0"} value={distanceInput} onChange={(e) => setDistanceInput(e.target.value.replace(/[^\d.,]/g, ""))} /></label>
          )}
          <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Average heart rate (optional)</span><input inputMode="numeric" style={input} placeholder="bpm" value={avgHr} onChange={(e) => setAvgHr(e.target.value.replace(/\D/g, "").slice(0, 3))} /></label>
          {simple ? (
            <div style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Effort</span>
              <div role="radiogroup" aria-label="Effort" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6 }}>
                {EFFORTS.map((e) => (
                  <button key={e.id} type="button" role="radio" aria-checked={effort === e.id} onClick={() => setEffort(e.id)} style={{ minHeight: 44, borderRadius: 10, border: `1px solid ${effort === e.id ? "var(--fc-accent)" : "var(--fc-border-strong)"}`, background: effort === e.id ? "var(--fc-accent)" : "transparent", color: effort === e.id ? "#ffffff" : "var(--fc-text)", fontSize: 14, fontWeight: 600 }}>{e.label}</button>
                ))}
              </div>
            </div>
          ) : (
            <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>RPE {rpe}</span><input type="range" min={1} max={10} value={rpe} onChange={(e) => setRpe(Number(e.target.value))} /></label>
          )}
        </section>

        <section style={card} aria-label="Health connections">
          <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: 0.72 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: 16 }}>Import from Apple Health, Health Connect, Garmin or Strava</strong>
              <div style={F.sub}>Steps, heart rate and workouts</div>
            </div>
            <ComingSoonInfo title="Health imports" detail="Your steps, heart rate and workouts will flow in automatically from Apple Health, Health Connect, Garmin and Strava." label="About health imports" />
          </div>
        </section>
      </main>

      <Sheet open={gpsPrimer} onClose={() => setGpsPrimer(false)} title="Use your location?">
        <p style={{ ...F.body, margin: 0 }}>4Core uses your location only while this screen is open, to measure distance, pace and draw your route.</p>
        <button type="button" className="fc-btn" onClick={() => { setGpsPrimer(false); startGps(); }}>Allow location</button>
        <button type="button" className="fc-btn-secondary" onClick={() => setGpsPrimer(false)}>Not now</button>
      </Sheet>
    </div>
  );
}

