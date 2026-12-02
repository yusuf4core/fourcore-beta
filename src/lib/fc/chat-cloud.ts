import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type ChatSummary = { chatId: string; kind: "dm" | "squad"; title: string; otherUserId: string | null; lastBody: string | null; lastAt: string | null; unread: number; muted: boolean; otherReadAt: string | null };
export type ChatMessage = { id: string; chat_id: string; sender_id: string; body: string; kind: string; masked: boolean; deleted_at: string | null; created_at: string };
export type Reaction = { message_id: string; user_id: string; emoji: string };

export const REACTIONS = ["👍", "🔥", "💪", "👏", "😂"] as const;
export const REPORT_REASONS = ["Bullying or harassment", "Hateful language", "Sexual content", "Threats or violence", "Spam", "Something else"] as const;

export async function loadChats(): Promise<ChatSummary[]> {
  const { data, error } = await supabase.rpc("get_my_chats");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ chatId: r.chat_id, kind: r.kind as "dm" | "squad", title: r.title ?? "Chat", otherUserId: r.other_user_id, lastBody: r.last_body, lastAt: r.last_at, unread: r.unread ?? 0, muted: r.muted, otherReadAt: r.other_read_at }))
    .sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
}

export async function openDm(friendId: string): Promise<string> {
  const { data, error } = await supabase.rpc("open_dm", { _friend: friendId });
  if (error || !data) throw new Error(error?.message.includes("locked") ? "Messaging is locked for your account." : "You can only message accepted friends.");
  return data;
}
export async function openSquadChat(squadId: string): Promise<string> {
  const { data, error } = await supabase.rpc("open_squad_chat", { _squad: squadId });
  if (error || !data) throw new Error("Could not open the squad chat.");
  return data;
}
export async function loadMessages(chatId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase.from("messages").select("*").eq("chat_id", chatId).order("created_at", { ascending: true }).limit(300);
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function loadReactions(ids: string[]): Promise<Reaction[]> {
  if (ids.length === 0) return [];
  const { data } = await supabase.from("message_reactions").select("message_id,user_id,emoji").in("message_id", ids);
  return data ?? [];
}
export async function markRead(chatId: string, userId: string) {
  await supabase.from("chat_members").update({ last_read_at: new Date().toISOString() }).eq("chat_id", chatId).eq("user_id", userId);
  window.dispatchEvent(new Event("fc-chats-changed"));
}

/** Total unread messages across chats, kept live with Realtime. RLS sends only rows the user may read. */
export function useUnreadChats(userId: string | null): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let timer: number | undefined;
    const refresh = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void loadChats().then((list) => setCount(list.filter((c) => !c.muted).reduce((t, c) => t + c.unread, 0))).catch(() => undefined);
      }, 400);
    };
    refresh();
    const channel = supabase
      .channel(`unread-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, refresh)
      .subscribe();
    window.addEventListener("fc-chats-changed", refresh);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("fc-chats-changed", refresh);
      void supabase.removeChannel(channel);
    };
  }, [userId]);
  return count;
}
