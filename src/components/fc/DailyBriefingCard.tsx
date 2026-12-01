import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CoachLabel } from "./Coach";
import { Chip, F, card } from "./ui";
import { todayKey } from "@/lib/fc/data";
import { buildRulesBriefing, sanitisePlainText, useCoachContext } from "@/lib/fc/coach-context";
import { generateBriefingServer } from "@/lib/fc/coach.functions";
import { useDemo } from "@/lib/fc/store";

export function DailyBriefingCard({
  showCoachLink = false,
  compact = false,
  onSelectBullet,
}: {
  showCoachLink?: boolean;
  compact?: boolean;
  onSelectBullet?: (question: string) => void;
}) {
  const s = useDemo();
  const nav = useNavigate();
  const ctx = useCoachContext();
  const runBriefing = useServerFn(generateBriefingServer);
  const [loading, setLoading] = useState(false);

  const today = todayKey();
  const cached = s.dailyBriefing && s.dailyBriefing.date === today ? s.dailyBriefing : null;
  const rulesFallback = buildRulesBriefing(ctx);

  const refresh = async () => {
    if (s.offline) {
      s.setDailyBriefing({ date: today, bullets: rulesFallback, source: "rules" });
      return;
    }
    setLoading(true);
    try {
      const res = await runBriefing({ data: { context: ctx } });
      if (res.bullets && res.bullets.length >= 3) {
        s.setDailyBriefing({ date: today, bullets: res.bullets.slice(0, 3), source: "ai" });
      } else {
        s.setDailyBriefing({ date: today, bullets: rulesFallback, source: "rules" });
      }
    } catch {
      s.setDailyBriefing({ date: today, bullets: rulesFallback, source: "rules" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!cached && !loading) void refresh();
  }, [today]);

  const bullets = (cached?.bullets ?? rulesFallback).map(sanitisePlainText);
  const source = cached?.source ?? "rules";

  const tapBullet = (bullet: string) => {
    const question = `Tell me more about this and what I should do next: "${bullet}"`;
    if (onSelectBullet) {
      onSelectBullet(question);
    } else {
      void nav({ to: "/coach", search: { q: question } });
    }
  };

  if (compact) {
    return (
      <section style={{ ...card, gap: 12 }} aria-label="4Core Coach briefing">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <CoachLabel label="4Core Coach" />
          <span style={{ ...F.bebas, color: "var(--fc-text-muted)" }}>{loading ? "Updating" : source === "ai" ? "AI" : "Rules"}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {bullets.slice(0, 2).map((bullet, i) => (
            <button
              key={i}
              type="button"
              onClick={() => tapBullet(bullet)}
              style={{
                ...F.body,
                textAlign: "left",
                padding: "10px 12px",
                minHeight: 44,
                borderRadius: 10,
                border: "1px solid var(--fc-border)",
                background: "var(--fc-surface-2)",
                color: "var(--fc-text)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <span style={{ flex: 1, minWidth: 0 }}>{bullet}</span>
              <span aria-hidden style={{ color: "var(--fc-accent-text)", fontWeight: 700, flexShrink: 0 }}>›</span>
            </button>
          ))}
        </div>
        {showCoachLink && <Link to="/coach" className="fc-btn-secondary" style={{ alignSelf: "flex-start", minHeight: 48, height: 48 }}>Ask 4Core Coach</Link>}
      </section>
    );
  }

  return (
    <div style={{ ...card, background: "#000000", color: "#ffffff", border: "1px solid rgba(255,255,255,0.14)", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <CoachLabel label="4Core Coach" dark />
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Chip color={source === "ai" ? "#d8bfff" : "#d8d8d8"}>{loading ? "Updating" : source === "ai" ? "AI briefing" : "Rules briefing"}</Chip>
          <button onClick={() => void refresh()} disabled={loading} style={{ minHeight: 44, padding: "0 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.35)", background: "transparent", color: "#ffffff", fontSize: 14, fontWeight: 600 }}>Refresh</button>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {bullets.map((bullet, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tapBullet(bullet)}
            style={{
              textAlign: "left",
              padding: "10px 12px",
              minHeight: 44,
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "rgba(255,255,255,0.06)",
              color: "#f2f2f2",
              ...F.body,
              fontSize: 15,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span style={{ flex: 1, minWidth: 0 }}>{bullet}</span>
            <span aria-hidden style={{ color: "#d8bfff", fontWeight: 700, flexShrink: 0 }}>›</span>
          </button>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ ...F.subDark }}>Tap any point to chat. Guidance, not medical advice.</span>
        {showCoachLink && <Link to="/coach" className="fc-btn-light" style={{ minHeight: 48, height: 48 }}>Ask coach</Link>}
      </div>
    </div>
  );
}
