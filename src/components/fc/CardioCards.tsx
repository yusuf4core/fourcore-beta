import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RunIcon } from "./icons";
import { F, Sheet, card } from "./ui";
import { CARDIO_KINDS, EFFORTS, cardioKindMeta, cardioPrs, formatPace, miToKm, paceSeries, type CardioData, type CardioKind, type Effort } from "@/lib/fc/cardio";
import { todayKey } from "@/lib/fc/data";
import { useDemo } from "@/lib/fc/store";
import { Button } from "@/components/ui/button";

const input = { minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16, width: "100%" } as const;

export function PastCardioSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDemo();
  const units = s.profile.units;
  const [kind, setKind] = useState<CardioKind>("run");
  const [date, setDate] = useState(todayKey());
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [distance, setDistance] = useState("");
  const [effort, setEffort] = useState<Effort | null>("steady");
  const [error, setError] = useState("");
  const meta = cardioKindMeta(kind);

  const save = () => {
    const durationSec = (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60;
    if (durationSec < 60) { setError("Add at least 1 minute."); return; }
    if (date > todayKey()) { setError("Pick today or an earlier date."); return; }
    const d = parseFloat(distance.replace(",", "."));
    const distanceKm = meta.distance && Number.isFinite(d) && d > 0 ? (units === "imperial" ? miToKm(d) : d) : null;
    const cardio: CardioData = { kind, durationSec, distanceKm, avgHr: null, effort, rpe: effort ? EFFORTS.find((e) => e.id === effort)?.rpe ?? null : null, gps: false, manual: true };
    s.logWorkout({ date, week: s.programmeWeek, programmeId: "cardio", dayId: `cardio-${kind}`, title: meta.label, durationMin: Math.round(durationSec / 60), volumeKg: 0, prs: cardioPrs(s.workoutLog, cardio), exercises: [], cardio });
    toast.success(`${meta.label} added.`);
    setError("");
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Add a past cardio session">
      <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Type</span>
        <select style={input} value={kind} onChange={(e) => setKind(e.target.value as CardioKind)}>{CARDIO_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select>
      </label>
      <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Date</span><input type="date" style={input} max={todayKey()} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Hours</span><input inputMode="numeric" style={input} value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, "").slice(0, 2))} /></label>
        <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Minutes</span><input inputMode="numeric" style={input} value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))} /></label>
      </div>
      {meta.distance && <label style={{ display: "grid", gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Distance ({units === "imperial" ? "mi" : "km"}, optional)</span><input inputMode="decimal" style={input} value={distance} onChange={(e) => setDistance(e.target.value.replace(/[^\d.,]/g, ""))} /></label>}
      <div role="radiogroup" aria-label="Effort" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6 }}>
        {EFFORTS.map((e) => <button key={e.id} type="button" role="radio" aria-checked={effort === e.id} onClick={() => setEffort(e.id)} style={{ minHeight: 44, borderRadius: 10, border: `1px solid ${effort === e.id ? "var(--fc-accent)" : "var(--fc-border-strong)"}`, background: effort === e.id ? "var(--fc-accent)" : "transparent", color: effort === e.id ? "#ffffff" : "var(--fc-text)", fontSize: 14, fontWeight: 600 }}>{e.label}</button>)}
      </div>
      {error && <p role="alert" style={{ ...F.sub, color: "var(--fc-danger)", margin: 0 }}>{error}</p>}
      <button type="button" className="fc-btn" onClick={save}>Save session</button>
    </Sheet>
  );
}

export function CardioStartCard() {
  const nav = useNavigate();
  const [past, setPast] = useState(false);
  const [start, setStart] = useState(false);
  const [kind, setKind] = useState<CardioKind>("run");
  const [outdoor, setOutdoor] = useState(true);
  return (
    <section style={{ ...card, gridColumn: "1 / -1" }} aria-label="Cardio">
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <RunIcon size={20} />
        <h2 style={{ ...F.bebas, margin: 0 }}>Cardio</h2>
      </div>
      <p style={{ ...F.sub, margin: 0 }}>Run, walk, cycle, row, swim, intervals, HIIT, skipping or sports. Time, distance and pace, no reps.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Button className="fc-btn" onClick={() => setStart(true)}>Start cardio</Button>
        <button type="button" className="fc-btn-secondary" onClick={() => setPast(true)}>Add a past session</button>
      </div>
      <PastCardioSheet open={past} onClose={() => setPast(false)} />
      <Sheet open={start} onClose={() => setStart(false)} title="Start cardio">
        <div className="fc-issue-form"><label>Activity<select aria-label="Cardio activity" value={kind} onChange={(e) => setKind(e.target.value as CardioKind)}>{(["run", "walk", "cycle", "row", "intervals", "other"] as const).map((id) => <option key={id} value={id}>{cardioKindMeta(id).label}</option>)}</select></label>
        <div className="fc-seg-track" role="radiogroup" aria-label="Cardio location"><Button variant="ghost" role="radio" aria-checked={!outdoor} onClick={() => setOutdoor(false)}>Indoor</Button><Button variant="ghost" role="radio" aria-checked={outdoor} onClick={() => setOutdoor(true)}>Outdoor</Button></div>
        <Button className="fc-btn" onClick={() => { setStart(false); void nav({ to: "/cardio", search: { kind, outdoor, title: cardioKindMeta(kind).label } }); }}>Open tracker</Button></div>
      </Sheet>
    </section>
  );
}

export function PaceChart() {
  const s = useDemo();
  const units = s.profile.units;
  const kinds = CARDIO_KINDS.filter((k) => k.distance && paceSeries(s.workoutLog, k.id).length > 0);
  const [kind, setKind] = useState<CardioKind>(kinds[0]?.id ?? "run");
  const series = paceSeries(s.workoutLog, kind);
  const prs = s.workoutLog.filter((w) => w.cardio).flatMap((w) => w.prs.map((p) => ({ p, date: w.date }))).slice(-5).reverse();
  return (
    <section style={{ ...card, gridColumn: "1 / -1" }} aria-label="Pace over time">
      <h2 style={{ ...F.bebas, margin: 0 }}>Pace over time</h2>
      {kinds.length > 1 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {kinds.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} style={{ minHeight: 40, padding: "0 12px", borderRadius: 999, border: "1px solid var(--fc-border-strong)", background: kind === k.id ? "var(--fc-accent)" : "transparent", color: kind === k.id ? "#fff" : "var(--fc-text)", fontSize: 14, fontWeight: 600 }}>{k.label}</button>)}
        </div>
      )}
      {series.length === 0 ? (
        <p style={{ ...F.sub, margin: 0 }}>Log a cardio session with distance to see your pace trend.</p>
      ) : (
        <PaceLine points={series.map((p) => p.secPerKm * (units === "imperial" ? 1.609344 : 1))} labels={series.map((p) => p.date.slice(5))} units={units} />
      )}
      {prs.length > 0 && <div style={{ display: "grid", gap: 4 }}>{prs.map((x) => <div key={`${x.date}-${x.p}`} style={{ fontSize: 14 }}><strong>{x.p}</strong> <span style={F.sub}>{x.date}</span></div>)}</div>}
    </section>
  );
}

function PaceLine({ points, labels, units }: { points: number[]; labels: string[]; units: "metric" | "imperial" }) {
  const w = 320, h = 140, pad = 24;
  const min = Math.min(...points), max = Math.max(...points);
  const span = Math.max(1, max - min);
  // Faster pace (lower seconds) plots higher.
  const xy = points.map((v, i) => [pad + (points.length === 1 ? (w - pad * 2) / 2 : (i * (w - pad * 2)) / (points.length - 1)), pad + ((v - min) / span) * (h - pad * 2)] as const);
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={`Pace from ${formatPace(points[0]!, units)} to ${formatPace(points[points.length - 1]!, units)}`}>
        <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--fc-accent-text)" strokeWidth="3" strokeLinejoin="round" />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="var(--fc-accent-text)" />)}
      </svg>
      <figcaption style={{ ...F.sub, display: "flex", justifyContent: "space-between" }}><span>{labels[0]} · {formatPace(points[0]!, units)}</span><span>{labels[labels.length - 1]} · {formatPace(points[points.length - 1]!, units)}</span></figcaption>
    </figure>
  );
}
