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

/** Filter each subscription to a chat the user can read, and tear it down on membership changes. */
export function useUnreadChats(userId: string | null): number {
  const [count, setCount] = useState(0);
  const [chatIds, setChatIds] = useState<string[]>([]);
  useEffect(() => {
    setCount(0); setChatIds([]);
    if (!userId) return;
    let active = true;
    let timer: number | undefined;
    const refresh = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void loadChats().then((list) => {
          if (!active) return;
          setCount(list.filter((c) => !c.muted).reduce((t, c) => t + c.unread, 0));
          const ids = list.map((c) => c.chatId).sort();
          setChatIds((old) => old.join() === ids.join() ? old : ids);
        }).catch(() => undefined);
      }, 300);
    };
    refresh();
    const poll = window.setInterval(refresh, 20000);
    window.addEventListener("fc-chats-changed", refresh);
    window.addEventListener("focus", refresh);
    return () => { active = false; if (timer) clearTimeout(timer); clearInterval(poll); window.removeEventListener("fc-chats-changed", refresh); window.removeEventListener("focus", refresh); };
  }, [userId]);
  useEffect(() => {
    const bump = () => window.dispatchEvent(new Event("fc-chats-changed"));
    const channels = chatIds.map((id) => supabase.channel(`unread-${id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${id}` }, bump)
      .subscribe((status) => { if (status === "SUBSCRIBED") bump(); }));
    return () => { for (const channel of channels) void supabase.removeChannel(channel); };
  }, [chatIds]);
  return count;
}
