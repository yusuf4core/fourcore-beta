import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { InfoButton } from "@/components/fc/Help";
import { PointsIcon } from "@/components/fc/icons";
import { OffersList } from "@/components/fc/OffersList";
import { Chip, F, PageHeader, SegmentedControl, body, card } from "@/components/fc/ui";
import { FOUNDATION, nextCopy, nextReward, rewardAt, thresholds } from "@/lib/fc/data";
import { pageHead } from "@/lib/fc/head";
import { isUnder16, useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/_app/rewards")({
  head: pageHead("Rewards", "Lifetime points, member offers and the 4Core Foundation in one calm view."),
  component: Rewards,
});

type Segment = "points" | "wallet" | "offers" | "foundation";

function Rewards() {
  const s = useDemo();
  const nav = useNavigate();
  const savedSeg = s.tabState["/rewards"]?.segment as Segment | undefined;
  const [segment, setSegmentState] = useState<Segment>(savedSeg ?? "points");
  const setSegment = (nextSeg: Segment) => {
    setSegmentState(nextSeg);
    s.setTabState("/rewards", { segment: nextSeg });
  };
  const list = thresholds(Math.max(s.points, 900));
  const next = nextReward(s.points, s.foundersClaimed);
  const under16 = isUnder16(s.dob);

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Rewards" />
      <SegmentedControl
        ariaLabel="Rewards sections"
        value={segment}
        onChange={setSegment}
        options={[{ id: "points", label: "Points" }, { id: "wallet", label: "Wallet" }, { id: "offers", label: "Offers" }, { id: "foundation", label: "Foundation" }]}
      />
      <div style={body}>
        <div key={segment} className="fc-seg-panel" style={{ maxWidth: 1040, margin: "0 auto" }}>
          {segment === "points" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <section style={{ ...card, background: "#000000", color: "#ffffff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ ...F.bebas, color: "#d8bfff" }}>Lifetime points</span>
                  <InfoButton termId="points-vs-xp" dark />
                </div>
                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                  <div style={{ ...F.big, fontSize: "clamp(64px, 16vw, 80px)", lineHeight: 0.84, display: "inline-flex", alignItems: "center", gap: 12 }}>
                    <PointsIcon size={40} color="#9b5cff" />
                    {s.points.toLocaleString("en-GB")}
                  </div>
                  <div style={{ flex: "1 1 240px", maxWidth: 480 }}>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>Next: {next.title}</div>
                    <div style={{ ...F.ocr, color: "#d8d8d8", marginTop: 6, display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <PointsIcon size={15} color="#d8d8d8" />
                      {s.points.toLocaleString("en-GB")} / {next.at.toLocaleString("en-GB")} pts
                    </div>
                  </div>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: "#2a2a2a", overflow: "hidden" }}>
                  <div className="fc-grow" style={{ height: "100%", width: `${next.pct}%`, background: "#5802ae" }} />
                </div>
                <p style={{ ...F.body, color: "#e8e8e8", margin: 0 }}>{nextCopy(s.points, s.foundersClaimed)}</p>
              </section>

              <section style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <h2 style={{ ...F.bebas, margin: 0 }}>Reward ladder</h2>
                  <span style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{s.claimed.length} claimed</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {list.map((at) => {
                    const reward = rewardAt(at, s.foundersClaimed);
                    const reached = at <= s.points;
                    const isNext = at === next.at;
                    const claimed = s.claimed.includes(at);
                    const remaining = Math.max(0, at - s.points);
                    return (
                      <div key={at} style={{ display: "flex", gap: 12, padding: "12px 12px", borderRadius: 12, background: "var(--fc-surface-2)", alignItems: "flex-start" }}>
                        <span aria-hidden style={{ width: 12, height: 12, marginTop: 8, borderRadius: 3, transform: "rotate(45deg)", background: reached ? "var(--fc-accent-text)" : "var(--fc-surface)", border: `2px solid ${reached ? "var(--fc-accent-text)" : isNext ? "var(--fc-text)" : "var(--fc-text-muted)"}`, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                            <span style={{ ...F.num, fontSize: 28, display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <PointsIcon size={18} color={reached ? "var(--fc-accent-text)" : "var(--fc-text-muted)"} />
                              {at.toLocaleString("en-GB")}
                            </span>
                            <strong style={{ fontSize: 16 }}>{reward.title}</strong>
                          </div>
                          {reward.desc && <div style={F.sub}>{reward.desc}</div>}
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            {reached && reward.kind !== "raffle" && !claimed && <button className="fc-btn" onClick={() => nav({ to: "/claim/$points", params: { points: String(at) } })}>Claim</button>}
                            {claimed && <Chip color="#5802ae">Claimed</Chip>}
                            {reached && reward.kind === "raffle" && <Chip color="#5802ae">Entered</Chip>}
                            {isNext && <Chip color="#5802ae">{remaining} pts to go</Chip>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {segment === "wallet" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <section style={card} aria-labelledby="wallet-title">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <h2 id="wallet-title" style={{ ...F.title, fontSize: 22, margin: 0 }}>Rewards wallet</h2>
                    <p style={{ ...F.sub, margin: "4px 0 0" }}>Streak milestones, league prizes and referral bonuses.</p>
                  </div>
                  <Chip color="#5802ae">{s.game.walletRewards.length} items</Chip>
                </div>
                {s.game.walletRewards.length === 0 ? (
                  <p style={{ ...F.sub, margin: 0 }}>No wallet rewards yet. Hit a 30-day streak or place top 3 in your league.</p>
                ) : (
                  <div>
                    {s.game.walletRewards.map((rw) => {
                      const isCan = rw.kind === "can";
                      const sourceLabel = rw.source === "league" ? "League prize" : rw.source === "referral" ? "Referral bonus" : "Streak milestone";
                      return (
                        <div key={rw.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 0", borderTop: "1px solid var(--fc-border)", flexWrap: "wrap" }}>
                          <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                            <span style={{ ...F.data, color: "var(--fc-accent-text)", fontWeight: 700 }}>{sourceLabel}</span>
                            <div style={{ fontWeight: 700, fontSize: 16, marginTop: 2 }}>{rw.title}</div>
                            <div style={{ ...F.sub, marginTop: 2 }}>
                              {isCan && under16 ? "Non-stim 4Core cans only (under 16)." : rw.detail}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            {rw.redeemed ? (
                              <Chip color="#4a4a4a">Redeemed</Chip>
                            ) : rw.claimed ? (
                              <button
                                type="button"
                                className="fc-btn"
                                style={{ height: 48, padding: "0 18px" }}
                                onClick={() => {
                                  s.redeemWalletReward(rw.id);
                                  toast.success(isCan && under16 ? "Redeemed (non-stim can)" : `${rw.title} redeemed`);
                                }}
                              >
                                Redeem
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="fc-btn-secondary"
                                style={{ height: 48, padding: "0 18px" }}
                                onClick={() => {
                                  s.claimWalletReward(rw.id);
                                  toast.success(`${rw.title} claimed`);
                                }}
                              >
                                Claim
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {segment === "offers" && <OffersList />}

          {segment === "foundation" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <section style={{ ...card, background: "#5802ae", color: "#ffffff" }}>
                <img alt="4Core Foundation" src={FOUNDATION} style={{ height: 56, width: "auto", alignSelf: "flex-start" }} />
                <h2 style={{ ...F.big, fontSize: 38, margin: 0 }}>Performance should be for everyone.</h2>
                <p style={{ ...F.body, color: "#ffffff", margin: 0 }}>The 4Core Foundation backs community strength sessions and performance nutrition for young athletes. Members get free clinics and a way to support the next generation.</p>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
