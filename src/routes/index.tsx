import { createFileRoute, Navigate } from "@tanstack/react-router";
import "../designs/4core-styles.css";
import { FourSplash } from "@/components/fc/Brand";
import { useDemo, useHydrated } from "@/lib/fc/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "4Core" },
      { name: "description", content: "Scan every can, track your 4Core intake, training and points, and work toward free cans as you go." },
      { property: "og:title", content: "4Core" },
      { property: "og:description", content: "Scan every can, track your 4Core intake, training and points, and work toward free cans as you go." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const ok = useHydrated();
  const onboarded = useDemo((s) => s.onboarded);
  if (!ok) return <FourSplash />;
  return <Navigate to={onboarded ? "/today" : "/onboarding"} replace />;
}
