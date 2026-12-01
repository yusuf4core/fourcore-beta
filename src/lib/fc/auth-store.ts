import type { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";

type AuthState = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  cloudReadyFor: string | null;
  setAuth: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
};

export const useAuth = create<AuthState>((set) => ({
  loading: true,
  session: null,
  user: null,
  cloudReadyFor: null,
  setAuth: (session) => set({ session, user: session?.user ?? null, loading: false }),
  setLoading: (loading) => set({ loading }),
}));

export function firstNameFromUser(user: User | null): string {
  const metadata = user?.user_metadata as Record<string, unknown> | undefined;
  const candidate = metadata?.["given_name"] ?? metadata?.["full_name"] ?? metadata?.["name"];
  if (typeof candidate === "string" && candidate.trim()) return candidate.trim().split(" ")[0] ?? "Member";
  return user?.email?.split("@")[0] ?? "Member";
}
