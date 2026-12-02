import { createFileRoute, Link } from "@tanstack/react-router";
import "../designs/4core-styles.css";
import { F } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/claim/$points")({
  head: pageHead("Rewards coming soon", "4Core points and can rewards are coming soon. XP, levels, streaks and badges still work."),
  component: ClaimComingSoon,
});

function ClaimComingSoon() {
  return (
    <div className="fourcore-design" style={{ minHeight: "100dvh", background: "var(--fc-bg)", color: "var(--fc-text)", display: "grid", placeItems: "center", padding: 24 }}>
      <main style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: 18 }}>
        <span style={{ ...F.label, color: "var(--fc-accent-text)" }}>4Core rewards</span>
        <h1 style={{ ...F.big, fontSize: "clamp(42px, 10vw, 68px)", margin: 0 }}>Points are coming soon.</h1>
        <p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>When 4Core cans launch, scan the code under the tab to earn points and unlock rewards.</p>
        <p style={{ ...F.body, margin: 0 }}>For now, keep building XP, levels, streaks and badges.</p>
        <Link to="/rewards" className="fc-btn" style={{ textDecoration: "none", alignSelf: "flex-start" }}>Back to Rewards</Link>
      </main>
    </div>
  );
}
