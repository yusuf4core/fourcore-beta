import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { FourSplash } from "@/components/fc/Brand";
import { pageHead } from "@/lib/fc/head";
import { useDemo } from "@/lib/fc/store";
import { useAuth } from "@/lib/fc/auth-store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/invite/$code")({
  head: pageHead("4Core invite", "Accept a real friend or squad invite and start your own 4Core account."),
  component: InviteRedirect,
});

function InviteRedirect() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const user = useAuth((state) => state.user);
  const authLoading = useAuth((state) => state.loading);
  const ran = useRef(false);
  const [message, setMessage] = useState("Opening your invite…");

  useEffect(() => {
    if (authLoading || ran.current) return;
    ran.current = true;
    if (!user) {
      useDemo.getState().updatePendingOnboarding({ inviteCode: code });
      void navigate({ to: "/onboarding", search: { invite: code } });
      return;
    }
    const accept = async () => {
      const { data: friendData } = await supabase.rpc("request_friend", { _code: code });
      if (friendData?.[0]?.ok) {
        setMessage(friendData[0].message);
        await navigate({ to: "/squad" });
        return;
      }
      const { data: squadData } = await supabase.rpc("join_squad", { _code: code });
      if (squadData?.[0]?.ok) {
        await navigate({ to: "/squad" });
        return;
      }
      setMessage(squadData?.[0]?.squad_name ?? friendData?.[0]?.message ?? "This invite is invalid or no longer available.");
    };
    void accept();
  }, [authLoading, user, code, navigate]);

  return <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#000000", color: "#ffffff", padding: 24, textAlign: "center" }}><div><FourSplash /><p>{message}</p>{message !== "Opening your invite…" && <button className="fc-btn-light" onClick={() => void navigate({ to: "/today" })}>Back to Today</button>}</div></div>;
}
