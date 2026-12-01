import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { FourSplash } from "@/components/fc/Brand";
import { pageHead } from "@/lib/fc/head";
import { useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/invite/$code")({
  head: pageHead("Squad invite", "Set up 4Core in a minute, then join your friend's squad."),
  component: InviteRedirect,
});

function InviteRedirect() {
  const { code } = Route.useParams();
  const nav = useNavigate();

  useEffect(() => {
    const state = useDemo.getState();
    state.updatePendingOnboarding({ inviteCode: code });
    state.set({ onboarded: false, onboardStep: 0 });
    void nav({ to: "/onboarding", search: { invite: code } });
  }, [code, nav]);

  return <FourSplash />;
}