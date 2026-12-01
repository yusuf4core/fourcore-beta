import { createFileRoute, Navigate } from "@tanstack/react-router";
import "../designs/4core-styles.css";
import { FourSplash } from "@/components/fc/Brand";
import { useDemo, useHydrated } from "@/lib/fc/store";
import { useAuth } from "@/lib/fc/auth-store";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "4Core" },
      { name: "description", content: "Track food, water, training and recovery, build your 4 Cores and train with real friends." },
      { property: "og:title", content: "4Core" },
      { property: "og:description", content: "Track food, water, training and recovery, build your 4 Cores and train with real friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const ok = useHydrated();
  const onboarded = useDemo((s) => s.onboarded);
  const user = useAuth((s) => s.user);
  const authLoading = useAuth((s) => s.loading);
  const cloudReadyFor = useAuth((s) => s.cloudReadyFor);
  if (!ok || authLoading || (user && cloudReadyFor !== user.id)) return <FourSplash />;
  if (user && onboarded) return <Navigate to="/today" replace />;
  return <Navigate to="/onboarding" replace />;
}
