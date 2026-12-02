import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import "../../designs/4core-styles.css";
import { BackIcon, MoreHorizontalIcon } from "@/components/fc/icons";
import { F, Sheet } from "@/components/fc/ui";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import { REACTIONS, REPORT_REASONS, loadChats, loadMessages, loadReactions, markRead, type ChatMessage, type ChatSummary, type Reaction } from "@/lib/fc/chat-cloud";
import { pageHead } from "@/lib/fc/head";
import { messagingAllowed, QUICK_REPLIES, SUPPORT_NOTE } from "@/lib/fc/moderation";
import { sendChatMessage } from "@/lib/fc/messaging.functions";
import { useDemo, userAge } from "@/lib/fc/store";
import { blockRealPerson } from "@/lib/fc/social-cloud";

export const Route = createFileRoute("/_authenticated/chat/$chatId")({
  head: pageHead("Chat", "Messages with friends and squads on 4Core."),
  component: ChatScreen,
});

function ChatScreen() {
  const { chatId } = Route.useParams();
  const nav = useNavigate();
  const user = useAuth((s) => s.user);
  const me = user?.id ?? "";
  const s = useDemo();
  const send = useServerFn(sendChatMessage);
  const [summary, setSummary] = useState<ChatSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [people, setPeople] = useState<Record<string, string>>({});
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const [support, setSupport] = useState(false);
  const [menuFor, setMenuFor] = useState<ChatMessage | null>(null);
  const [reportFor, setReportFor] = useState<ChatMessage | null>(null);
  const [chatMenu, setChatMenu] = useState(false);
  const [trainOpen, setTrainOpen] = useState(false);
  const [trainTime, setTrainTime] = useState(s.usualTrainingTime || "18:30");
  const [gate, setGate] = useState<{ ok: boolean; reason: string } | null>(null);
  const messageIds = useRef<string[]>([]);
  messageIds.current = messages.map((m) => m.id);
  const endRef = useRef<HTMLDivElement | null>(null);
  const pressTimer = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    const msgs = await loadMessages(chatId).catch(() => []);
    setMessages(msgs);
    setReactions(await loadReactions(msgs.map((m) => m.id)));
    if (me) await markRead(chatId, me);
  }, [chatId, me]);

  useEffect(() => {
    if (!me) return;
    void (async () => {
      const { data: profile } = await supabase.from("profiles").select("date_of_birth,social_enabled,messaging_enabled").eq("id", me).single();
      const dob = profile?.date_of_birth ? new Date(`${profile.date_of_birth}T00:00:00`) : null;
      const age = dob ? userAge({ d: String(dob.getDate()), m: String(dob.getMonth() + 1), y: String(dob.getFullYear()) }) : null;
      setGate(messagingAllowed(age, Boolean(profile?.social_enabled), profile?.messaging_enabled !== false));
      const list = await loadChats().catch(() => []);
      setSummary(list.find((c) => c.chatId === chatId) ?? null);
      const { data: ppl } = await supabase.rpc("get_chat_people", { _chat_id: chatId });
      setPeople(Object.fromEntries((ppl ?? []).map((p) => [p.user_id, p.first_name])));
      await refresh();
    })();
  }, [me, chatId, refresh]);

  // Live: new and removed messages in this chat. RLS limits events to members.
  useEffect(() => {
    let t: number | undefined;
    const bump = () => { if (t) window.clearTimeout(t); t = window.setTimeout(() => void refresh(), 250); };
    const channel = supabase
      .channel(`chat-${chatId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, bump)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, bump)
      .subscribe((status) => { if (status === "SUBSCRIBED") bump(); });
    // Read receipts and reactions refresh gently while the chat is open.
    const poll = window.setInterval(() => {
      void loadChats().then((l) => setSummary(l.find((c) => c.chatId === chatId) ?? null)).catch(() => undefined);
      void loadReactions(messageIds.current).then(setReactions);
    }, 10000);
    return () => { if (t) window.clearTimeout(t); window.clearInterval(poll); void supabase.removeChannel(channel); };
  }, [chatId, refresh]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  const submit = async (body: string, kind: "text" | "nudge" | "cheer" | "train" = "text") => {
    const clean = body.trim();
    if (!clean || sending) return;
    setSending(true);
    setNote("");
    try {
      const res = await send({ data: { chatId, body: clean, kind } });
      if (res.sent) {
        if (kind === "text") setText("");
        await refresh();
      } else if (res.supportive) {
        setSupport(true);
      } else {
        setNote(res.note);
      }
    } catch {
      setNote("That message didn't send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const toggleReaction = async (m: ChatMessage, emoji: string) => {
    const mine = reactions.some((r) => r.message_id === m.id && r.user_id === me && r.emoji === emoji);
    if (mine) await supabase.from("message_reactions").delete().eq("message_id", m.id).eq("user_id", me).eq("emoji", emoji);
    else await supabase.from("message_reactions").insert({ message_id: m.id, user_id: me, emoji });
    setMenuFor(null);
    setReactions(await loadReactions(messages.map((x) => x.id)));
  };

  const report = async (m: ChatMessage, reason: string) => {
    const { error } = await supabase.from("message_reports").insert({ message_id: m.id, reporter_id: me, reason });
    setReportFor(null);
    if (error) toast.error("Could not send that report.");
    else toast.success("Report sent. The 4Core team will review it.");
  };

  const block = async (userId: string) => {
    if (!window.confirm(`Block ${people[userId] ?? "this person"}? You won't see their messages or social updates.`)) return;
    await blockRealPerson(userId);
    setMenuFor(null);
    toast.success("Person blocked");
    if (summary?.kind === "dm") void nav({ to: "/squad" });
  };

  const setMuted = async (muted: boolean) => {
    await supabase.from("chat_members").update({ muted }).eq("chat_id", chatId).eq("user_id", me);
    setSummary((cur) => (cur ? { ...cur, muted } : cur));
    window.dispatchEvent(new Event("fc-chats-changed"));
    setChatMenu(false);
  };
  const leave = async () => {
    if (!window.confirm("Leave this chat? You can open it again later.")) return;
    await supabase.from("chat_members").update({ left_at: new Date().toISOString() }).eq("chat_id", chatId).eq("user_id", me);
    window.dispatchEvent(new Event("fc-chats-changed"));
    void nav({ to: "/squad" });
  };

  const lastMine = useMemo(() => [...messages].reverse().find((m) => m.sender_id === me), [messages, me]);
  const seen = Boolean(summary?.kind === "dm" && lastMine && summary.otherReadAt && summary.otherReadAt >= lastMine.created_at);

  const startPress = (m: ChatMessage) => {
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => setMenuFor(m), 450);
  };
  const endPress = () => window.clearTimeout(pressTimer.current);

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", height: "100dvh", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#000000", color: "#ffffff", padding: "8px 12px", paddingTop: "max(8px, env(safe-area-inset-top))", flexShrink: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", alignItems: "center", gap: 6 }}>
          <button type="button" aria-label="Back to Squad" onClick={() => void nav({ to: "/squad" })} style={{ width: 44, height: 44, border: 0, borderRadius: 999, background: "transparent", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><BackIcon size={22} color="#ffffff" /></button>
          <h1 style={{ ...F.title, fontSize: 20, margin: 0, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{summary?.title ?? "Chat"}</h1>
          <button type="button" aria-label="Chat options" onClick={() => setChatMenu(true)} style={{ width: 44, height: 44, border: 0, borderRadius: 999, background: "transparent", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><MoreHorizontalIcon size={22} color="#ffffff" /></button>
        </div>
      </header>

      {gate && !gate.ok ? (
        <main style={{ flex: 1, display: "grid", placeItems: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center", display: "grid", gap: 12 }}>
            <h2 style={{ ...F.title, fontSize: 24, margin: 0 }}>Messaging is locked</h2>
            <p style={{ ...F.body, margin: 0 }}>{gate.reason}</p>
            <button type="button" className="fc-btn" onClick={() => void nav({ to: "/squad" })}>Back to Squad</button>
          </div>
        </main>
      ) : (
        <>
          <main aria-label="Messages" style={{ flex: 1, overflowY: "auto", padding: "16px 12px" }}>
            <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 8 }}>
              {messages.length === 0 && <p style={{ ...F.sub, textAlign: "center" }}>No messages yet. Say hello, or send a nudge.</p>}
              {messages.map((m) => {
                const mine = m.sender_id === me;
                const rx = reactions.filter((r) => r.message_id === m.id);
                const grouped = REACTIONS.map((e) => ({ e, n: rx.filter((r) => r.emoji === e).length, mine: rx.some((r) => r.emoji === e && r.user_id === me) })).filter((g) => g.n > 0);
                return (
                  <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start" }}>
                    {!mine && summary?.kind === "squad" && <span style={{ ...F.sub, fontSize: 13, margin: "0 6px 2px" }}>{people[m.sender_id] ?? "Member"}</span>}
                    <div
                      className="fc-chat-bubble"
                      data-private-text
                      role="button"
                      tabIndex={0}
                      aria-label={`Message from ${mine ? "you" : people[m.sender_id] ?? "member"}. Press and hold for options.`}
                      onPointerDown={() => startPress(m)}
                      onPointerUp={endPress}
                      onPointerLeave={endPress}
                      onContextMenu={(e) => { e.preventDefault(); setMenuFor(m); }}
                      onKeyDown={(e) => { if (e.key === "Enter") setMenuFor(m); }}
                      style={{ background: mine ? "#5802ae" : "var(--fc-surface)", color: mine ? "#ffffff" : "var(--fc-text)", border: mine ? 0 : "1px solid var(--fc-border)", fontStyle: m.deleted_at ? "italic" : "normal", opacity: m.deleted_at ? 0.7 : 1 }}
                    >
                      {m.deleted_at ? "Message removed" : m.body}
                    </div>
                    {grouped.length > 0 && (
                      <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                        {grouped.map((g) => <button key={g.e} type="button" onClick={() => void toggleReaction(m, g.e)} aria-label={`${g.e} ${g.n}`} style={{ minHeight: 28, height: 28, borderRadius: 999, border: `1px solid ${g.mine ? "var(--fc-accent)" : "var(--fc-border)"}`, background: "var(--fc-surface)", padding: "0 8px", fontSize: 13 }}>{g.e} {g.n}</button>)}
                      </div>
                    )}
                    {m.id === lastMine?.id && seen && <span style={{ ...F.sub, fontSize: 13, marginTop: 2 }}>Seen</span>}
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
          </main>

          <footer style={{ flexShrink: 0, background: "var(--fc-surface)", borderTop: "1px solid var(--fc-border)", padding: "8px 12px max(12px, env(safe-area-inset-bottom))" }}>
            <div style={{ maxWidth: 720, margin: "0 auto", display: "grid", gap: 8 }}>
              {note && <p role="alert" style={{ margin: 0, fontSize: 14, color: "var(--fc-warn)" }}>{note}</p>}
              <div style={{ display: "flex", gap: 6, overflowX: "auto" }} aria-label="Quick replies">
                <button type="button" className="fc-btn-secondary" style={{ height: 40, minHeight: 40, fontSize: 14, padding: "0 12px", flexShrink: 0 }} disabled={sending} onClick={() => void submit(QUICK_REPLIES.nudge, "nudge")}>Nudge</button>
                <button type="button" className="fc-btn-secondary" style={{ height: 40, minHeight: 40, fontSize: 14, padding: "0 12px", flexShrink: 0 }} disabled={sending} onClick={() => void submit(QUICK_REPLIES.cheer, "cheer")}>Cheer</button>
                <button type="button" className="fc-btn-secondary" style={{ height: 40, minHeight: 40, fontSize: 14, padding: "0 12px", flexShrink: 0 }} disabled={sending} onClick={() => setTrainOpen(true)}>Train together?</button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); void submit(text); }} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <textarea aria-label="Message" value={text} maxLength={1000} rows={1} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(text); } }} placeholder="Message" style={{ flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 12, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "12px", fontSize: 16, fontFamily: "inherit", resize: "none" }} />
                <button type="submit" className="fc-btn" disabled={sending || !text.trim()} style={{ height: 48 }}>{sending ? "Sending" : "Send"}</button>
              </form>
            </div>
          </footer>
        </>
      )}

      <Sheet open={Boolean(menuFor)} onClose={() => setMenuFor(null)} title="Message options">
        {menuFor && !menuFor.deleted_at && (
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }} aria-label="React">
            {REACTIONS.map((e) => <button key={e} type="button" aria-label={`React ${e}`} onClick={() => void toggleReaction(menuFor, e)} style={{ width: 52, height: 52, borderRadius: 999, border: "1px solid var(--fc-border)", background: "var(--fc-surface-2)", fontSize: 24 }}>{e}</button>)}
          </div>
        )}
        {menuFor && menuFor.sender_id !== me && <button type="button" className="fc-btn-secondary" onClick={() => { setReportFor(menuFor); setMenuFor(null); }}>Report message</button>}
        {menuFor && menuFor.sender_id !== me && <button type="button" className="fc-btn-secondary" style={{ color: "var(--fc-danger)", borderColor: "var(--fc-danger)" }} onClick={() => void block(menuFor.sender_id)}>Block {people[menuFor.sender_id] ?? "user"}</button>}
      </Sheet>
      <Sheet open={Boolean(reportFor)} onClose={() => setReportFor(null)} title="Report message">
        <p style={{ ...F.sub, margin: 0 }}>Why are you reporting this? The 4Core team sees the message and a little context around it.</p>
        {REPORT_REASONS.map((r) => <button key={r} type="button" className="fc-row-btn" style={{ borderTop: "1px solid var(--fc-border)" }} onClick={() => reportFor && void report(reportFor, r)}>{r}</button>)}
      </Sheet>
      <Sheet open={chatMenu} onClose={() => setChatMenu(false)} title="Chat options">
        <button type="button" className="fc-btn-secondary" onClick={() => void setMuted(!summary?.muted)}>{summary?.muted ? "Unmute chat" : "Mute chat"}</button>
        <button type="button" className="fc-btn-secondary" onClick={() => void leave()}>Leave chat</button>
        {summary?.kind === "dm" && summary.otherUserId && <button type="button" className="fc-btn-secondary" style={{ color: "var(--fc-danger)", borderColor: "var(--fc-danger)" }} onClick={() => void block(summary.otherUserId!)}>Block {summary.title}</button>}
      </Sheet>
      <Sheet open={trainOpen} onClose={() => setTrainOpen(false)} title="Train together?">
        <label style={{ display: "grid", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Session time</span><input type="time" value={trainTime} onChange={(e) => setTrainTime(e.target.value)} style={{ minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /></label>
        <button type="button" className="fc-btn" onClick={() => { setTrainOpen(false); void submit(QUICK_REPLIES.train(trainTime), "train"); }}>Send invite</button>
      </Sheet>
      <Sheet open={support} onClose={() => setSupport(false)} title="You're not alone">
        <p style={{ ...F.body, margin: 0 }}>{SUPPORT_NOTE}</p>
        <a className="fc-btn" href="tel:116123">Call Samaritans 116 123</a>
        <a className="fc-btn-secondary" href="sms:85258?&body=SHOUT">Text SHOUT to 85258</a>
        <a className="fc-btn-secondary" href="tel:08001111">Call Childline 0800 1111</a>
      </Sheet>
    </div>
  );
}
