import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonInfo } from "@/components/fc/ComingSoon";
import { OffersList } from "@/components/fc/OffersList";
import { PointsIcon } from "@/components/fc/icons";
import { F, PageHeader, body, card } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";
import { levelFromXp } from "@/lib/fc/game";
import { useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/_authenticated/_app/rewards")({
  head: pageHead("Rewards", "Points and rewards are coming soon. Your XP and levels still work in the beta."),
  component: Rewards,
});

function Rewards() {
  const xp = useDemo((state) => state.game.xp);
  const level = levelFromXp(xp);
  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Rewards" />
      <div style={body}><div style={{ maxWidth: 800, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <section style={{ ...card, background: "#000000", color: "#ffffff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}><span style={{ ...F.label, color: "#d8bfff" }}>Points</span><ComingSoonInfo title="Points, rewards and offers" detail="Points are coming soon. When 4Core cans launch, scan the code under the tab to earn points and unlock rewards." /></div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, opacity: 0.65 }}><PointsIcon size={30} color="#9b5cff" /><span style={{ ...F.num, fontSize: 56 }}>0</span><span style={{ ...F.bebas, padding: "6px 10px", border: "1px solid #555555", borderRadius: 999 }}>Coming soon</span></div>
          <p style={{ ...F.body, color: "#e8e8e8", margin: 0 }}>When 4Core cans launch, scan the code under the tab to earn points and unlock rewards.</p>
          <button type="button" className="fc-btn-light" disabled style={{ alignSelf: "flex-start", opacity: 0.5 }}>Scan a can</button>
        </section>
        <section style={card}><span style={F.bebas}>Still working in the beta</span><h2 style={{ ...F.title, fontSize: 24, margin: 0 }}>Level {level.level} · {level.title}</h2><p style={{ ...F.body, margin: 0 }}>{xp} XP. Levels, streaks and badges still grow from your real activity.</p></section>
        <OffersList />
      </div></div>
    </div>
  );
}
