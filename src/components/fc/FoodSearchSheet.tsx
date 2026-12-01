import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Chip, F, Sheet } from "@/components/fc/ui";
import { SKUS } from "@/lib/fc/data";
import {
  UK_FOODS,
  emptyNutrients,
  nutrientsForItem,
  searchFoods,
  sumNutrients,
  type FoodItem,
} from "@/lib/fc/foods";
import { MEALS, useDemo, useTodayLog, type MealType, type SavedMealItem } from "@/lib/fc/store";

type Tab = "search" | "quick" | "saved" | "4core";

const pill = (active: boolean) =>
  ({
    height: 36,
    padding: "0 12px",
    borderRadius: 8,
    border: active ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)",
    background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)",
    color: active ? "var(--fc-accent-text)" : "var(--fc-text)",
    fontWeight: 600,
    fontSize: 13,
    whiteSpace: "nowrap",
  }) as const;

const field = {
  height: 46,
  width: "100%",
  border: "1px solid var(--fc-border-strong)",
  borderRadius: 8,
  padding: "0 12px",
  fontSize: 16,
  background: "var(--fc-input-bg)",
  color: "var(--fc-text)",
} as const;

export function FoodSearchSheet({
  open,
  onClose,
  initialMeal,
}: {
  open: boolean;
  onClose: () => void;
  initialMeal: MealType;
}) {
  const s = useDemo();
  const todayLog = useTodayLog();
  const [tab, setTab] = useState<Tab>("search");
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodItem[]>(UK_FOODS.slice(0, 12));
  const [source, setSource] = useState<"live" | "offline">("offline");
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<FoodItem | null>(null);
  const [unitMode, setUnitMode] = useState<"serving" | "grams">("serving");
  const [amount, setAmount] = useState("1");

  // Quick add state
  const [qName, setQName] = useState("");
  const [qKcal, setQKcal] = useState("");
  const [qP, setQP] = useState("");
  const [qC, setQC] = useState("");
  const [qF, setQF] = useState("");
  const [qCaf, setQCaf] = useState("");

  // Saved meal builder state
  const [creatingMeal, setCreatingMeal] = useState(false);
  const [newMealName, setNewMealName] = useState("");
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  // 4Core manual state
  const [sku, setSku] = useState("citrus-high");
  const [portion, setPortion] = useState(1);

  useEffect(() => {
    if (open) {
      setMeal(initialMeal);
      setPicked(null);
    }
  }, [open, initialMeal]);

  useEffect(() => {
    if (!open || tab !== "search") return;
    const q = query.trim();
    if (!q) {
      setResults(UK_FOODS.slice(0, 12));
      setSource("offline");
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchFoods(q, s.offline, ctrl.signal).then((res) => {
        if (ctrl.signal.aborted) return;
        setResults(res.items);
        setSource(res.source);
        setLoading(false);
      });
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, open, tab, s.offline]);

  const selectFood = (item: FoodItem) => {
    setPicked(item);
    setUnitMode("serving");
    setAmount("1");
  };

  const parsedAmount = Math.max(0.1, parseFloat(amount) || (unitMode === "serving" ? 1 : 100));
  const isFav = (id: string) => s.favourites.some((f) => f.id === id);

  const submitPicked = () => {
    if (!picked) return;
    const n = nutrientsForItem(picked, unitMode, parsedAmount);
    const label = unitMode === "grams" ? `${Math.round(parsedAmount)}g` : picked.servingLabel;
    s.logFood(
      {
        meal,
        kind: "food",
        name: picked.name,
        ...(picked.brand ? { brand: picked.brand } : {}),
        servingLabel: label,
        qty: unitMode === "grams" ? 1 : parsedAmount,
        nutrients: n,
        source: "search",
      },
      picked,
    );
    setPicked(null);
    setQuery("");
    toast.success("Logged to Fuel");
    onClose();
  };

  const submitQuick = () => {
    const kcal = Math.max(0, Number(qKcal) || 0);
    const protein = Math.max(0, Number(qP) || 0);
    const carbs = Math.max(0, Number(qC) || 0);
    const fat = Math.max(0, Number(qF) || 0);
    const caffeine = Math.max(0, Number(qCaf) || 0);
    if (kcal === 0 && protein === 0 && carbs === 0 && fat === 0) return;
    const calcKcal = kcal || Math.round(protein * 4 + carbs * 4 + fat * 9);
    s.logFood({
      meal,
      kind: "food",
      name: qName.trim() || "Quick add",
      servingLabel: "1 entry",
      qty: 1,
      nutrients: { ...emptyNutrients(), kcal: calcKcal, protein, carbs, fat, caffeine },
      source: "quick-add",
    });
    setQName("");
    setQKcal("");
    setQP("");
    setQC("");
    setQF("");
    setQCaf("");
    toast.success("Logged to Fuel");
    onClose();
  };

  const submitNewMeal = () => {
    if (!newMealName.trim() || pickedIds.length === 0) return;
    const items: SavedMealItem[] = pickedIds
      .map((id) => {
        const fromLog = todayLog.find((l) => l.id === id);
        if (fromLog) {
          return {
            kind: fromLog.kind,
            ...(fromLog.sku ? { sku: fromLog.sku } : {}),
            name: fromLog.name,
            ...(fromLog.brand ? { brand: fromLog.brand } : {}),
            servingLabel: fromLog.servingLabel,
            qty: fromLog.qty,
            nutrients: fromLog.nutrients,
          };
        }
        const fromUk = UK_FOODS.find((f) => f.id === id);
        if (fromUk) {
          return {
            kind: "food" as const,
            name: fromUk.name,
            ...(fromUk.brand ? { brand: fromUk.brand } : {}),
            servingLabel: fromUk.servingLabel,
            qty: 1,
            nutrients: nutrientsForItem(fromUk, "serving", 1),
          };
        }
        return null;
      })
      .filter((x): x is SavedMealItem => x !== null);
    if (items.length === 0) return;
    s.saveMeal(newMealName, items);
    setNewMealName("");
    setPickedIds([]);
    setCreatingMeal(false);
  };

  const mealLabel = MEALS.find((m) => m.id === meal)?.label ?? "Meal";

  return (
    <Sheet open={open} onClose={onClose} title={`Add to ${mealLabel}`}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {(
          [
            ["search", "Search"],
            ["quick", "Quick add"],
            ["saved", "Saved"],
            ["4core", "4Core can"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setPicked(null); }} style={pill(tab === id)}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        {MEALS.map((m) => (
          <button
            key={m.id}
            aria-pressed={meal === m.id}
            onClick={() => setMeal(m.id)}
            style={{
              fontFamily: "var(--fc-font-body)",
              fontWeight: 600,
              fontSize: 14,
              minHeight: 44,
              padding: "8px 14px",
              borderRadius: 999,
              border: meal === m.id ? "1px solid #5802ae" : "1px solid var(--fc-border)",
              background: meal === m.id ? "#5802ae" : "var(--fc-surface)",
              color: meal === m.id ? "#ffffff" : "var(--fc-text-muted)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {tab === "search" && !picked && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              aria-label="Search food"
              placeholder="Search chicken, Pret, Tesco, oats..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={field}
            />
            {query && (
              <button onClick={() => setQuery("")} style={{ height: 46, padding: "0 12px", border: "1px solid var(--fc-border)", borderRadius: 8, background: "var(--fc-surface)", color: "var(--fc-text)", fontSize: 13 }}>
                Clear
              </button>
            )}
          </div>

          {!query.trim() && s.recents.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ ...F.bebas, fontSize: 13, color: "var(--fc-text-muted)" }}>Recent</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {s.recents.slice(0, 6).map((item) => (
                  <button key={item.id} onClick={() => selectFood(item)} style={pill(false)}>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!query.trim() && s.favourites.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ ...F.bebas, fontSize: 13, color: "var(--fc-text-muted)" }}>Favourites</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {s.favourites.slice(0, 6).map((item) => (
                  <button key={item.id} onClick={() => selectFood(item)} style={pill(false)}>
                    ★ {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ ...F.bebas, fontSize: 13, color: "var(--fc-text-muted)" }}>
              {query.trim() ? "Results" : "UK staples"}
            </span>
            <Chip color={source === "live" ? "#5802ae" : "#4a4a4a"}>
              {source === "live" ? "open food facts uk" : "uk staples"}
            </Chip>
          </div>

          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{ height: 56, borderRadius: 8, background: "var(--fc-surface-2)" }} />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div style={{ fontSize: 14, color: "var(--fc-text-muted)", padding: "12px 0" }}>
              No matches. Try a broader term or use Quick add.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {results.map((item) => {
                const serv = nutrientsForItem(item, "serving", 1);
                return (
                  <button
                    key={item.id}
                    onClick={() => selectFood(item)}
                    style={{
                      textAlign: "left",
                      padding: "12px 4px",
                      border: 0,
                      borderTop: "1px solid var(--fc-border)",
                      background: "transparent",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 16, color: "var(--fc-text)" }}>{item.name}</div>
                      <div style={{ fontSize: 14, color: "var(--fc-text-muted)" }}>
                        {item.brand ? `${item.brand} · ` : ""}
                        {item.servingLabel}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 13, color: "var(--fc-text)" }}>{serv.kcal} kcal</div>
                      <div style={{ fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", fontSize: 13, color: "var(--fc-accent-text)" }}>
                        {serv.protein}g P
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "search" && picked && (() => {
        const preview = nutrientsForItem(picked, unitMode, parsedAmount);
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <button onClick={() => setPicked(null)} style={{ border: 0, background: "transparent", padding: 0, color: "#5802ae", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                  ← Back to results
                </button>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{picked.name}</div>
                {picked.brand && <div style={{ fontSize: 13, color: "var(--fc-text-muted)" }}>{picked.brand}</div>}
              </div>
              <button
                aria-label={isFav(picked.id) ? "Remove favourite" : "Save favourite"}
                onClick={() => s.toggleFavourite(picked)}
                style={{ height: 44, padding: "0 12px", borderRadius: 8, border: "1px solid var(--fc-border)", background: "var(--fc-surface)", fontSize: 16, color: isFav(picked.id) ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}
              >
                {isFav(picked.id) ? "★" : "☆"}
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                aria-pressed={unitMode === "serving"}
                onClick={() => { setUnitMode("serving"); setAmount("1"); }}
                style={pill(unitMode === "serving")}
              >
                Serving ({picked.servingLabel})
              </button>
              <button
                aria-pressed={unitMode === "grams"}
                onClick={() => { setUnitMode("grams"); setAmount(String(picked.servingGrams || 100)); }}
                style={pill(unitMode === "grams")}
              >
                Grams (g)
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                aria-label={unitMode === "serving" ? "Servings" : "Grams"}
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ ...field, width: 110, fontFamily: "var(--fc-font-data)", fontVariantNumeric: "tabular-nums", textAlign: "center" }}
              />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(unitMode === "serving" ? ["0.5", "1", "1.5", "2"] : ["50", "100", "150", "200"]).map((v) => (
                  <button key={v} onClick={() => setAmount(v)} style={pill(amount === v)}>
                    {unitMode === "grams" ? `${v}g` : `${v}x`}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: "var(--fc-surface-2)", borderRadius: 10, padding: 14, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, textAlign: "center" }}>
              {[
                ["Kcal", String(preview.kcal)],
                ["Protein", `${preview.protein}g`],
                ["Carbs", `${preview.carbs}g`],
                ["Fat", `${preview.fat}g`],
              ].map(([l, v]) => (
                <div key={l}>
                  <div style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{l}</div>
                  <div style={{ fontWeight: 700, fontSize: 16, marginTop: 2 }}>{v}</div>
                </div>
              ))}
            </div>

            <button className="fc-btn" onClick={submitPicked}>
              Add to {mealLabel}
            </button>
          </div>
        );
      })()}

      {tab === "quick" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input placeholder="Label (optional, e.g. Post-run shake)" value={qName} onChange={(e) => setQName(e.target.value)} style={field} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input inputMode="numeric" placeholder="Calories (kcal)" value={qKcal} onChange={(e) => setQKcal(e.target.value.replace(/\D/g, ""))} style={field} />
            <input inputMode="numeric" placeholder="Protein (g)" value={qP} onChange={(e) => setQP(e.target.value.replace(/\D/g, ""))} style={field} />
            <input inputMode="numeric" placeholder="Carbs (g)" value={qC} onChange={(e) => setQC(e.target.value.replace(/\D/g, ""))} style={field} />
            <input inputMode="numeric" placeholder="Fat (g)" value={qF} onChange={(e) => setQF(e.target.value.replace(/\D/g, ""))} style={field} />
          </div>
          <input inputMode="numeric" placeholder="Caffeine mg (optional)" value={qCaf} onChange={(e) => setQCaf(e.target.value.replace(/\D/g, ""))} style={field} />
          <button className="fc-btn" onClick={submitQuick} disabled={!qKcal && !qP && !qC && !qF}>
            Add to {mealLabel}
          </button>
        </div>
      )}

      {tab === "saved" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {!creatingMeal ? (
            <>
              {s.savedMeals.length === 0 && <div style={{ fontSize: 14, color: "var(--fc-text-muted)" }}>No saved meals yet.</div>}
              {s.savedMeals.map((m) => {
                const tot = sumNutrients(m.items.map((i) => i.nutrients));
                return (
                  <div key={m.id} style={{ border: "1px solid var(--fc-border)", borderRadius: 10, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{m.name}</div>
                      <div style={{ fontSize: 14, color: "var(--fc-text-muted)" }}>
                        {m.items.length} items · {tot.kcal} kcal · {tot.protein}g P
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => { s.logSavedMeal(m.id, meal); toast.success("Saved meal logged"); onClose(); }}
                        style={{ minHeight: 48, padding: "0 14px", borderRadius: 8, border: 0, background: "#5802ae", color: "#ffffff", fontWeight: 700, fontSize: 14 }}
                      >
                        Log
                      </button>
                      <button
                        aria-label={`Delete ${m.name}`}
                        onClick={() => s.deleteSavedMeal(m.id)}
                        style={{ width: 48, height: 48, borderRadius: 8, border: "1px solid var(--fc-border)", background: "var(--fc-surface)", color: "var(--fc-text-muted)", fontSize: 16 }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                onClick={() => setCreatingMeal(true)}
                style={{ height: 46, borderRadius: 8, border: "1px solid var(--fc-border-strong)", background: "transparent", color: "var(--fc-text)", fontWeight: 600, fontSize: 14 }}
              >
                + Build saved meal
              </button>
            </>
          ) : (
            <>
              <input placeholder="Meal name (e.g. Post-gym bowl)" value={newMealName} onChange={(e) => setNewMealName(e.target.value)} style={field} />
              <div style={{ ...F.bebas, fontSize: 13, color: "var(--fc-text-muted)" }}>Pick items to combine</div>
              <div style={{ display: "flex", flexDirection: "column", maxHeight: 220, overflow: "auto", border: "1px solid var(--fc-border)", borderRadius: 8 }}>
                {UK_FOODS.slice(0, 12).map((f) => {
                  const on = pickedIds.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      aria-pressed={on}
                      onClick={() => setPickedIds(on ? pickedIds.filter((x) => x !== f.id) : [...pickedIds, f.id])}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        border: 0,
                        borderBottom: "1px solid var(--fc-border)",
                        background: on ? "var(--fc-accent-soft)" : "var(--fc-surface)",
                        color: "var(--fc-text)",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 14,
                      }}
                    >
                      <span style={{ fontWeight: on ? 700 : 400 }}>{f.name}</span>
                      <span style={{ ...F.ocr, color: on ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}>{on ? "added" : "+"}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button onClick={() => setCreatingMeal(false)} style={{ height: 48, borderRadius: 8, border: "1px solid var(--fc-border-strong)", background: "var(--fc-surface)", color: "var(--fc-text)", fontWeight: 600 }}>
                  Cancel
                </button>
                <button className="fc-btn" style={{ height: 48, padding: 0 }} disabled={!newMealName.trim() || pickedIds.length === 0} onClick={submitNewMeal}>
                  Save meal
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "4core" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
            {SKUS.filter((k) => k.launched).map((k) => (
              <button key={k.id} aria-label={k.name} aria-pressed={sku === k.id} className="fc-select" onClick={() => setSku(k.id)} style={{ background: "var(--fc-surface)", color: "var(--fc-text)", border: sku === k.id ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", borderRadius: 14, padding: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, minWidth: 0 }}>
                <img alt="" src={k.img} style={{ height: 84, width: "auto" }} />
                <span style={{ fontWeight: 600, fontSize: 13 }}>{k.name}</span>
              </button>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[1, 0.5].map((p) => (
              <button key={p} aria-pressed={portion === p} onClick={() => setPortion(p)} className="fc-select" style={{ height: 48, borderRadius: 8, border: portion === p ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)", background: "var(--fc-surface)", color: "var(--fc-text)", fontWeight: 600, fontSize: 16 }}>
                {p === 1 ? "Full can" : "Half can"}
              </button>
            ))}
          </div>
          <button className="fc-btn" onClick={() => { s.logManual(sku, portion, meal); toast.success("4Core can logged"); onClose(); }}>
            Add to {mealLabel}
          </button>
        </div>
      )}
    </Sheet>
  );
}