import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmptyState, F, card } from "./ui";
import { loadChats, openDm, type ChatSummary } from "@/lib/fc/chat-cloud";
import type { SocialPerson } from "@/lib/fc/social";

export function useOpenDm() {
  const nav = useNavigate();
  return async (friendId: string) => {
    try {
      const chatId = await openDm(friendId);
      await nav({ to: "/chat/$chatId", params: { chatId } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not open that chat.");
    }
  };
}

export function ChatList({ friends }: { friends: SocialPerson[] }) {
  const [chats, setChats] = useState<ChatSummary[] | null>(null);
  const open = useOpenDm();
  useEffect(() => {
    const load = () => void loadChats().then(setChats).catch(() => setChats([]));
    load();
    window.addEventListener("fc-chats-changed", load);
    return () => window.removeEventListener("fc-chats-changed", load);
  }, []);
  const withoutChat = friends.filter((f) => !chats?.some((c) => c.otherUserId === f.id));
  return (
    <>
      <section style={card} aria-label="Chats">
        <h2 style={{ ...F.title, fontSize: 22, margin: 0 }}>Messages</h2>
        <p style={{ ...F.sub, margin: 0 }}>Text and reactions with accepted friends and your squads. Every message is checked before it is delivered.</p>
        {chats === null ? <p style={F.sub}>Loading chats…</p> : chats.length === 0 ? (
          <EmptyState title="No chats yet" message="Message a friend below, or open a squad chat from Squads." />
        ) : chats.map((c) => (
          <Link key={c.chatId} to="/chat/$chatId" params={{ chatId: c.chatId }} className="fc-row-btn" style={{ textDecoration: "none", color: "inherit", borderTop: "1px solid var(--fc-border)" }}>
            <span style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ display: "block", fontSize: 16 }}>{c.title}{c.kind === "squad" ? " · Squad" : ""}{c.muted ? " · Muted" : ""}</strong>
              <span data-private-text style={{ ...F.sub, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.lastBody ?? "Say hello"}</span>
            </span>
            {c.unread > 0 && <span aria-label={`${c.unread} unread`} style={{ minWidth: 24, height: 24, borderRadius: 999, background: "#5802ae", color: "#ffffff", fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 6px" }}>{c.unread}</span>}
          </Link>
        ))}
      </section>
      {withoutChat.length > 0 && (
        <section style={card} aria-label="Start a chat">
          <h2 style={{ ...F.title, fontSize: 20, margin: 0 }}>Start a chat</h2>
          {withoutChat.map((f) => (
            <div key={f.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderTop: "1px solid var(--fc-border)" }}>
              <strong>{f.name}</strong>
              <button type="button" className="fc-btn-secondary" style={{ height: 44, minHeight: 44 }} onClick={() => void open(f.id)}>Message</button>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
