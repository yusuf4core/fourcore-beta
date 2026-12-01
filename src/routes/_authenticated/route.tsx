import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FourSplash } from "@/components/fc/Brand";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import { useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const user = useAuth((state) => state.user);
  const loading = useAuth((state) => state.loading);
  const cloudReadyFor = useAuth((state) => state.cloudReadyFor);
  const onboarded = useDemo((state) => state.onboarded);
  const [verified, setVerified] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.user) useAuth.getState().setAuth(null);
      else setVerified(data.user.id);
    });
    return () => { active = false; };
  }, [user]);

  if (loading || (user && (verified !== user.id || cloudReadyFor !== user.id))) return <FourSplash />;
  if (!user) return <Navigate to="/onboarding" search={{ signin: "1" }} replace />;
  if (!onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}
