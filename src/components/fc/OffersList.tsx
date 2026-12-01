import { ComingSoonInfo } from "./ComingSoon";
import { EmptyState } from "./ui";

export function OffersList() {
  return (
    <EmptyState
      title="Offers are coming soon"
      message="When 4Core cans launch, member drops and partner perks will appear here. No offers are active in the beta."
      action={<div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><button type="button" className="fc-btn-secondary" disabled>Nothing to claim yet</button><ComingSoonInfo title="Points, rewards and offers" detail="Points are coming soon. When 4Core cans launch, scan the code under the tab to earn points and unlock rewards." /></div>}
    />
  );
}
