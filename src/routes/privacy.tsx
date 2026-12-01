import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/fc/Legal";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/privacy")({
  head: pageHead("Privacy notice", "How 4Core stores, shares, exports and deletes your personal data."),
  component: () => <LegalPage kind="privacy" />,
});
