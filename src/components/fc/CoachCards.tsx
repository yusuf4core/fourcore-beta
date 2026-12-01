import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Chip, F } from "./ui";
import { skuById, stimLabel } from "@/lib/fc/data";
import { emptyNutrients } from "@/lib/fc/foods";
import {
  defaultMealSlotForTime,
  type CanSuggestion,
  type CoachContextPayload,
  type MealSuggestion,
  type ReminderSuggestion,
  type WaterSuggestion,
  type WorkoutTweakSuggestion,
} from "@/lib/fc/coach-context";
import { MEALS, isUnder16, useDemo, type MealType } from "@/lib/fc/store";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part.replace(/\*\*/g, "")}</span>;
  });
}

export function CoachMarkdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${key++}`}>
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      continue;
    }
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/) ?? line.match(/^\d+\.\s+(.*)$/);
    if (bulletMatch && bulletMatch[1]) {
      listItems.push(bulletMatch[1]);
    } else {
      flushList();
      blocks.push(<p key={`p-${key++}`}>{renderInline(line)}</p>);
    }
  }
  flushList();

  return <div className="fc-md" style={{ ...F.body, color: "var(--fc-text)" }}>{blocks}</div>;
}

const actionCardStyle = {
  border: "1px solid var(--fc-accent-text)",
  borderRadius: 12,
  padding: 14,
  background: "var(--fc-accent-soft)",
  display: "flex",
  flexDirection: "column" as const,
  gap: 10,
};

export function MealActionCard({
  meal,
  ctx,
  logged,
  onLogged,
}: {
  meal: MealSuggestion;
  ctx: CoachContextPayload;
  logged: boolean;
  onLogged: () => void;
}) {
  const s = useDemo();
  const [portion, setPortion] = useState(1);
  const [slot, setSlot] = useState<MealType>(meal.meal || defaultMealSlotForTime(ctx.localHour, ctx.sessions.nextSessionTime));

  const kcal = Math.round(meal.kcal * portion);
  const protein = Math.round(meal.protein * portion);
  const carbs = Math.round(meal.carbs * portion);
  const fat = Math.round(meal.fat * portion);

  const handleLog = () => {
    s.logFood({
      meal: slot,
      kind: "food",
      name: meal.name,
      servingLabel: portion === 1 ? meal.servingLabel : `${portion}x ${meal.servingLabel}`,
      qty: portion,
      nutrients: {
        ...emptyNutrients(),
        kcal,
        protein,
        carbs,
        fat,
        caffeine: isUnder16(s.dob) ? 0 : Math.round(meal.caffeine * portion),
      },
      source: "quick-add",
    });
    s.recordCoachAction(`meal-${meal.name}`, "Coach meal logged");
    onLogged();
    toast.success(`Logged ${meal.name} to Fuel`);
  };

  return (
    <div style={actionCardStyle} data-testid="coach-meal-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{meal.name}</div>
        {meal.estimate && <Chip color="#b84400">Estimate</Chip>}
      </div>
      {meal.items && meal.items.length > 0 && (
        <div style={F.sub}>Spotted: {meal.items.join(", ")}</div>
      )}
      <div style={{ fontFamily: "var(--fc-font-body)", fontSize: 14, fontWeight: 600, lineHeight: 1.4, color: "var(--fc-text-muted)" }}>
        <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums" }}>{kcal}</span> kcal ·{" "}
        <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums" }}>{protein}</span>g P ·{" "}
        <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums" }}>{carbs}</span>g C ·{" "}
        <span style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums" }}>{fat}</span>g F
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }} role="group" aria-label="Portion size">
          {[0.5, 1, 1.5, 2].map((p) => (
            <button
              key={p}
              type="button"
              disabled={logged}
              aria-pressed={portion === p}
              onClick={() => setPortion(p)}
              style={{
                minHeight: 48,
                padding: "0 10px",
                borderRadius: 8,
                border: portion === p ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border-strong)",
                background: portion === p ? "var(--fc-surface)" : "transparent",
                color: "var(--fc-text)",
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {p}x
            </button>
          ))}
        </div>
        <select
          aria-label="Meal slot"
          disabled={logged}
          value={slot}
          onChange={(e) => setSlot(e.target.value as MealType)}
          style={{
            minHeight: 48,
            borderRadius: 8,
            border: "1px solid var(--fc-border-strong)",
            background: "var(--fc-surface)",
            color: "var(--fc-text)",
            padding: "0 10px",
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {MEALS.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </div>
      <button
        type="button"
        className="fc-btn"
        disabled={logged}
        onClick={handleLog}
        style={{ minHeight: 44, height: 44, fontSize: 14, alignSelf: "flex-start" }}
      >
        {logged ? "Logged" : "Log meal"}
      </button>
    </div>
  );
}

export function ReminderActionCard({
  reminder,
  done,
  onDone,
}: {
  reminder: ReminderSuggestion;
  done: boolean;
  onDone: () => void;
}) {
  const s = useDemo();
  const schedule = () => {
    s.scheduleReminder(reminder);
    s.recordCoachAction(`rem-${reminder.time}-${reminder.title}`, "Coach reminder set");
    s.pushNotification(
      {
        type: "coach-briefing",
        category: "coach",
        title: `Reminder set for ${reminder.time}`,
        body: reminder.body,
        route: reminder.route,
      },
      { force: true },
    );
    onDone();
    toast.success(`Reminder set for ${reminder.time}`);
  };

  return (
    <div style={actionCardStyle} data-testid="coach-reminder-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{reminder.title}</span>
        <span style={{ ...F.ocr, color: "var(--fc-accent-text)" }}>{reminder.time}</span>
      </div>
      <div style={F.sub}>{reminder.body}</div>
      <button
        type="button"
        className="fc-btn"
        disabled={done}
        onClick={schedule}
        style={{ minHeight: 44, height: 44, fontSize: 14, alignSelf: "flex-start" }}
      >
        {done ? "Scheduled" : `Remind me at ${reminder.time}`}
      </button>
    </div>
  );
}

export function WorkoutTweakActionCard({
  tweak,
  done,
  onDone,
}: {
  tweak: WorkoutTweakSuggestion;
  done: boolean;
  onDone: () => void;
}) {
  const s = useDemo();
  const apply = () => {
    s.applyWorkoutTweak(tweak.dayId, {
      kind: tweak.kind,
      title: tweak.title,
      detail: tweak.detail,
      ...(tweak.exerciseId ? { exerciseId: tweak.exerciseId } : {}),
      ...(tweak.swapTo ? { swapTo: tweak.swapTo } : {}),
    });
    s.recordCoachAction(`tweak-${tweak.dayId}`, "Workout tweaked");
    onDone();
    toast.success("Train plan updated");
  };

  return (
    <div style={actionCardStyle} data-testid="coach-tweak-card">
      <div style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{tweak.title}</div>
      <div style={F.sub}>{tweak.detail}</div>
      <button
        type="button"
        className="fc-btn"
        disabled={done}
        onClick={apply}
        style={{ minHeight: 44, height: 44, fontSize: 14, alignSelf: "flex-start" }}
      >
        {done ? "Applied" : "Apply to Train plan"}
      </button>
    </div>
  );
}

export function WaterActionCard({
  water,
  done,
  onDone,
}: {
  water: WaterSuggestion;
  done: boolean;
  onDone: () => void;
}) {
  const s = useDemo();
  const logWater = () => {
    s.addWater(water.ml);
    s.recordCoachAction(`water-${water.ml}`, "Coach water logged");
    onDone();
    toast.success(`Added ${water.ml} ml water`);
  };

  return (
    <div style={{ ...actionCardStyle, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }} data-testid="coach-water-card">
      <div>
        <div style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{water.label}</div>
        <div style={F.sub}>Quick hydration log</div>
      </div>
      <button
        type="button"
        className="fc-btn"
        disabled={done}
        onClick={logWater}
        style={{ minHeight: 44, height: 44, fontSize: 14 }}
      >
        {done ? "Logged" : `+${water.ml} ml`}
      </button>
    </div>
  );
}

export function CanActionCard({
  can,
  ctx,
  done,
  onDone,
}: {
  can: CanSuggestion;
  ctx: CoachContextPayload;
  done: boolean;
  onDone: () => void;
}) {
  const s = useDemo();
  const sku = skuById(can.skuId);
  const allowed =
    sku.stim === "non"
      ? ctx.status.can_have_non_stim
      : sku.stim === "low"
        ? ctx.status.can_have_low_stim
        : ctx.status.can_have_high_stim;

  if (!allowed || ctx.consumed.caffeine + sku.caffeine > 400) return null;

  const logCan = () => {
    s.logManual(sku.id, 1, defaultMealSlotForTime(ctx.localHour, ctx.sessions.nextSessionTime));
    onDone();
    toast.success(`Logged ${sku.name} to Fuel`);
  };

  return (
    <div style={{ ...actionCardStyle, flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }} data-testid="coach-can-card">
      <img alt="" src={sku.img} style={{ height: 56, width: "auto", flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 140 }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: "var(--fc-text)" }}>{sku.name}, {stimLabel(sku.stim)}</div>
        <div style={F.sub}>30g protein · 5g creatine · {sku.caffeine}mg caffeine</div>
      </div>
      <button
        type="button"
        className="fc-btn"
        disabled={done}
        onClick={logCan}
        style={{ minHeight: 44, height: 44, fontSize: 14 }}
      >
        {done ? "Logged" : "Log can"}
      </button>
    </div>
  );
}