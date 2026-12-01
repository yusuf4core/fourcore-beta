import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/fc/Legal";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/terms")({
  head: pageHead("Terms of use", "The plain-English rules for using the 4Core beta."),
  component: () => <LegalPage kind="terms" />,
});
