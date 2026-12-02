import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import { flushCloudQueue, loadCloudAccount, resetCloudMirror, saveCloudSnapshot } from "@/lib/fc/cloud";
import { freshData, useDemo, useHydrated } from "@/lib/fc/store";

export function AuthRuntime() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const user = useAuth((state) => state.user);
  const setAuth = useAuth((state) => state.setAuth);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setAuth(data.session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setAuth(session);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        const appearance = useDemo.getState().appearance;
        useDemo.setState({ ...freshData(), appearance });
        useAuth.setState({ cloudReadyFor: null });
        resetCloudMirror();
        void queryClient.cancelQueries();
        queryClient.clear();
        try { window.localStorage.removeItem("4core-demo"); } catch { /* no local cache to clear */ }
      }
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router, setAuth]);

  const userId = user?.id;
  useEffect(() => {
    if (!hydrated || !user || !userId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;
    const online = () => {
      void flushCloudQueue(userId).then(() => saveCloudSnapshot(userId));
    };
    useAuth.setState({ cloudReadyFor: null });
    resetCloudMirror();

    const boot = async () => {
      await flushCloudQueue(userId);
      await loadCloudAccount(user);
      if (!active) return;
      useAuth.setState({ cloudReadyFor: userId });
      unsubscribe = useDemo.subscribe(() => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          if (active) void saveCloudSnapshot(userId);
        }, 1400);
      });
      window.addEventListener("online", online);
    };
    void boot();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      unsubscribe?.();
      window.removeEventListener("online", online);
    };
  }, [hydrated, userId]);

  return null;
}
