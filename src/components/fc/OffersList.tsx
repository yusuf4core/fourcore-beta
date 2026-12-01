import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Chip, EmptyState, F, card, grid } from "./ui";
import { formatCountdown, getTargetedOffers, offerTypeLabel, type Offer } from "@/lib/fc/offers";
import { useDemo, userAge } from "@/lib/fc/store";

export function OffersList({ showNotices = true }: { showNotices?: boolean }) {
  const s = useDemo();
  const nav = useNavigate();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const age = userAge(s.dob);
  const offers = getTargetedOffers({
    points: s.points,
    foundersClaimed: s.foundersClaimed,
    scans: s.scans,
    log: s.log,
    workoutLog: s.workoutLog,
    age,
    dob: s.dob,
    marketingConsent: s.consents.marketing,
    redeemedIds: s.redeemedOffers,
  });
  const active = offers.filter((o) => o.status === "active");
  const past = offers.filter((o) => o.status !== "active");

  const copyCode = async (offer: Offer) => {
    if (offer.code && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(offer.code);
      } catch {
        // The visible code still works when clipboard access is restricted.
      }
    }
    setCopiedId(offer.id);
    toast.success("Code copied");
    window.setTimeout(() => setCopiedId((cur) => (cur === offer.id ? null : cur)), 2500);
  };

  const handleAction = (offer: Offer) => {
    if (offer.route) {
      void nav({ to: offer.route });
      return;
    }
    if (offer.code) void copyCode(offer);
    s.redeemOffer(offer.id);
    if (!offer.code) toast.success("Offer saved");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {showNotices && !s.consents.marketing && (
        <div style={{ ...card, padding: 16, gap: 8 }}>
          <strong style={{ fontSize: 16 }}>General member offers</strong>
          <div style={F.sub}>Marketing pushes are off. You can still use every eligible offer here.</div>
        </div>
      )}
      {showNotices && age < 18 && (
        <div style={{ ...card, padding: 16, background: "var(--fc-warn-bg)", borderColor: "var(--fc-warn)" }}>
          <div style={{ ...F.body, fontSize: 14 }}>Under-18 protection is on. Caffeinated product promotions are hidden.</div>
        </div>
      )}

      {active.length === 0 ? (
        <EmptyState title="No offers right now" message="New member drops and partner perks will land here." />
      ) : (
        <div className="fc-card-grid" style={grid}>
          {active.map((offer) => {
            return (
              <article
                key={offer.id}
                style={{
                  ...card,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <Chip color="#5802ae">
                    {offerTypeLabel(offer.type)}
                  </Chip>
                  <span style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{formatCountdown(offer.expiresAt, nowMs)}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ ...F.num, fontSize: 28, color: "var(--fc-accent-text)" }}>{offer.value}</div>
                  <h3 style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>{offer.title}</h3>
                  <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: "var(--fc-text-muted)" }}>{offer.body}</p>
                </div>
                <div style={{ fontFamily: "var(--fc-font-body)", fontSize: 14, lineHeight: 1.45, color: "var(--fc-text-muted)" }}>
                  {offer.reason}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: "auto" }}>
                  <button type="button" className="fc-btn" onClick={() => handleAction(offer)}>
                    {copiedId === offer.id && offer.code ? `Copied ${offer.code}` : offer.cta}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {past.length > 0 && (
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ ...F.bebas, margin: 0, color: "var(--fc-text-muted)" }}>Past offers</h2>
          <div className="fc-card-grid" style={grid}>
            {past.map((offer) => (
              <div key={offer.id} style={{ ...card, opacity: 0.76 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <Chip color={offer.status === "redeemed" ? "#5802ae" : "#4a4a4a"}>{offer.status}</Chip>
                  <span style={{ ...F.ocr, color: "var(--fc-text-muted)" }}>{offerTypeLabel(offer.type)}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{offer.title}</div>
                <div style={F.sub}>{offer.body}</div>
                {offer.code && offer.status === "redeemed" && <div style={{ ...F.ocr, color: "var(--fc-accent-text)" }}>Code: {offer.code}</div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
