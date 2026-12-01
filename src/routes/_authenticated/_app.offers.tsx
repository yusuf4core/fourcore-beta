import { createFileRoute } from "@tanstack/react-router";
import { OffersList } from "@/components/fc/OffersList";
import { PageHeader, body } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/_authenticated/_app/offers")({
  head: pageHead("Offers", "Member drops, double points weekends, partner perks and Foundation sessions."),
  component: Offers,
});

function Offers() {
  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Offers" backTo="/today" backLabel="Back" />
      <div style={body}>
        <div style={{ maxWidth: 1040, margin: "0 auto" }}>
          <OffersList />
        </div>
      </div>
    </div>
  );
}
