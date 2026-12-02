import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AddFriendsSheet } from "@/components/fc/AddFriendsSheet";
import { Chip, EmptyState, F, PageHeader, SegmentedControl, Sheet, StreakBadge, body, card } from "@/components/fc/ui";
import { levelFromXp, weeklyXpFromLedger } from "@/lib/fc/game";
import { pageHead } from "@/lib/fc/head";
import { isUnder16, useDemo, userAge } from "@/lib/fc/store";
import { useAuth } from "@/lib/fc/auth-store";
import { acceptRealFriend, blockRealPerson, declineRealFriend, loadRealSocial, reportRealPerson } from "@/lib/fc/social-cloud";
import { supabase } from "@/integrations/supabase/client";
import { ChatList, useOpenDm } from "@/components/fc/ChatList";
import { openSquadChat } from "@/lib/fc/chat-cloud";
import { useNavigate } from "@tanstack/react-router";
import type { SocialPerson } from "@/lib/fc/social";

export const Route = createFileRoute("/_authenticated/_app/squad")({
  head: pageHead("Squad", "Real friends, squads, weekly XP and shared activity on 4Core."),
  component: Squad,
});

type Segment = "friends" | "squads" | "activity" | "messages";

function Squad() {
  const s = useDemo();
  const nav = useNavigate();
  const openDm = useOpenDm();
  const squadChat = async (id: string) => { try { const chatId = await openSquadChat(id); await nav({ to: "/chat/$chatId", params: { chatId } }); } catch { toast.error("Could not open squad chat."); } };
  const user = useAuth((state) => state.user);
  const [segment, setSegment] = useState<Segment>("friends");
  const [addFriendsOpen, setAddFriendsOpen] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<SocialPerson | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [friendCode, setFriendCode] = useState("");
  const [socialEnabled, setSocialEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [crewCode, setCrewCode] = useState("");
  const [newSquadName, setNewSquadName] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const under16 = isUnder16(s.dob);
  const age = userAge(s.dob);
  const lvl = levelFromXp(s.game.xp);
  const social = s.social;

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await loadRealSocial(user.id);
      s.set({ social: data.social });
      setInviteCode(data.inviteCode);
      setFriendCode(data.friendCode);
      setSocialEnabled(data.socialEnabled);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load social updates");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void refresh(); }, [refresh]);

  if (under16) {
    return <div className="fc-page" style={{ background: "var(--fc-bg)" }}><PageHeader title="Squad" /><div style={body}><div style={{ maxWidth: 680, margin: "0 auto" }}><EmptyState title="Squad is for 16 and over" message="Friends, squads and activity sharing are locked under 16 to keep younger athletes safe. You still have tracking, training and Coach." action={<Link to="/today" className="fc-btn">Back to Today</Link>} /></div></div></div>;
  }

  const enableSocial = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ social_enabled: true }).eq("id", user.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSocialEnabled(true);
    s.setPrivacy({ visibility: "friends", leagues: false, shareWorkouts: false, sharePrs: false, shareStreak: true, shareLevel: false });
    await refresh();
  };

  if (!socialEnabled && !loading) {
    return <div className="fc-page" style={{ background: "var(--fc-bg)" }}><PageHeader title="Squad" /><div style={body}><div style={{ maxWidth: 680, margin: "0 auto" }}><EmptyState title={age < 18 ? "Social is off at 16 to 17" : "Social is switched off"} message="Turn it on to share only your first name, current streak and weekly XP. Food, body data and Coach chats always stay private." action={<button type="button" className="fc-btn" onClick={() => void enableSocial()}>Turn on social</button>} /></div></div></div>;
  }

  const leaderboard = [{ id: user?.id ?? "self", name: s.name.split(" ")[0] || "You", weeklyXp: weeklyXpFromLedger(s.game.xpLedger), isUser: true }, ...social.friends.map((friend) => ({ id: friend.id, name: friend.name, weeklyXp: friend.weeklyXp, isUser: false }))].sort((a, b) => b.weeklyXp - a.weeklyXp);
  const incoming = social.requests.filter((request) => request.direction === "incoming");
  const outgoing = social.requests.filter((request) => request.direction === "outgoing");

  const shareSquad = async (code: string) => {
    const url = `${window.location.origin}/invite/${code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Join my 4Core squad", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Squad invite copied");
      }
    } catch {
      // The person closed their share sheet.
    }
  };

  const createSquad = async () => {
    const { data, error } = await supabase.rpc("create_squad", { _name: newSquadName });
    if (error) toast.error(error.message);
    else {
      toast.success(`${data?.[0]?.name ?? "Squad"} created`);
      setNewSquadName("");
      await refresh();
    }
  };

  const joinSquad = async () => {
    const { data, error } = await supabase.rpc("join_squad", { _code: crewCode });
    if (error) toast.error(error.message);
    else if (!data?.[0]?.ok) toast.error(data?.[0]?.squad_name ?? "Could not join that squad");
    else {
      toast.success(`Joined ${data[0].squad_name}`);
      setCrewCode("");
      await refresh();
    }
  };

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Squad" />
      <SegmentedControl ariaLabel="Squad sections" value={segment} onChange={setSegment} options={[{ id: "friends", label: "Friends" }, { id: "squads", label: "Squads" }, { id: "activity", label: "Activity" }, { id: "messages", label: "Messages" }]} />
      <div style={body}><div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <section style={{ ...card, background: "#000000", color: "#ffffff", flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}><div><span style={{ ...F.label, color: "#d8bfff" }}>Level {lvl.level} · {lvl.title}</span><div style={{ ...F.num, fontSize: 32, marginTop: 4 }}>{s.game.weeklyXp} weekly XP</div></div><StreakBadge days={s.game.streakDays} size={20} fontSize={16} color="#ffffff" /></section>

        {segment === "messages" && <ChatList friends={social.friends} />}
        {segment === "friends" && <>
          <section style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><div><h2 style={{ ...F.title, fontSize: 22, margin: 0 }}>Friends</h2><p style={{ ...F.sub, margin: "4px 0 0" }}>Real people. Only first name, streak and weekly XP are shared.</p></div><button className="fc-btn" onClick={() => setAddFriendsOpen(true)}>Add friends</button></div>
            {incoming.length > 0 && <div><h3 style={F.bebas}>Requests</h3>{incoming.map((request) => <div key={request.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 0", borderTop: "1px solid var(--fc-border)", flexWrap: "wrap" }}><strong>{request.person.name}</strong><div style={{ display: "flex", gap: 8 }}><button className="fc-btn" style={{ height: 44, minHeight: 44 }} onClick={() => void acceptRealFriend(request.id).then(refresh).then(() => toast.success("Friend added"))}>Accept</button><button className="fc-btn-secondary" style={{ height: 44, minHeight: 44 }} onClick={() => void declineRealFriend(request.id).then(refresh)}>Decline</button></div></div>)}</div>}
            {outgoing.length > 0 && <div><h3 style={F.bebas}>Waiting to be accepted</h3>{outgoing.map((request) => <div key={request.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}><span>{request.person.name}</span><Chip color="#4a4a4a">Pending</Chip></div>)}</div>}
            {social.friends.length === 0 && incoming.length === 0 && outgoing.length === 0 ? <EmptyState title="No friends yet" message="Share your link or add someone with their friend code." action={<button className="fc-btn-secondary" onClick={() => setAddFriendsOpen(true)}>Add your first friend</button>} /> : social.friends.map((friend) => <button key={friend.id} className="fc-row-btn" onClick={() => setSelectedFriend(friend)}><span style={{ display: "flex", alignItems: "center", gap: 12 }}><span style={{ width: 40, height: 40, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{friend.initials}</span><span><strong style={{ display: "block", fontSize: 16 }}>{friend.name}</strong><StreakBadge days={friend.streak} size={14} fontSize={13} /></span></span><span style={F.data}>{friend.weeklyXp} XP</span></button>)}
          </section>
          <section style={card}><h2 style={{ ...F.title, fontSize: 20, margin: 0 }}>Friends weekly leaderboard</h2><p style={{ ...F.sub, margin: 0 }}>Resets Monday at 00:00 UK time.</p>{leaderboard.map((row, index) => <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid var(--fc-border)", background: row.isUser ? "var(--fc-accent-soft)" : "transparent" }}><span style={{ ...F.num, width: 28 }}>{index + 1}</span><span style={{ flex: 1, fontWeight: row.isUser ? 700 : 500 }}>{row.name}{row.isUser ? " (You)" : ""}</span><strong style={F.data}>{row.weeklyXp} XP</strong></div>)}</section>
        </>}

        {segment === "squads" && <>
          <section style={card}><h2 style={{ ...F.title, fontSize: 20, margin: 0 }}>Create a squad</h2><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input aria-label="New squad name" value={newSquadName} onChange={(event) => setNewSquadName(event.target.value)} placeholder="Sunday training crew" style={{ flex: "1 1 200px", height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /><button className="fc-btn" disabled={newSquadName.trim().length < 2} onClick={() => void createSquad()}>Create</button></div></section>
          <section style={card}><h2 style={{ ...F.title, fontSize: 20, margin: 0 }}>Join with an invite</h2><div style={{ display: "flex", gap: 8 }}><input aria-label="Squad invite code" value={crewCode} onChange={(event) => setCrewCode(event.target.value.toUpperCase())} placeholder="Invite code" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /><button className="fc-btn" disabled={!crewCode.trim()} onClick={() => void joinSquad()}>Join</button></div></section>
          {social.crews.length === 0 ? <EmptyState title="No squads yet" message="Create one and invite your training friends." /> : social.crews.map((crew) => <section key={crew.id} style={card}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}><div><h2 style={{ ...F.title, fontSize: 22, margin: 0 }}>{crew.name}</h2><p style={{ ...F.sub, margin: "4px 0 0" }}>{crew.members.length} members · Weekly leaderboard</p></div><div style={{ display: "flex", gap: 8 }}><button className="fc-btn-secondary" onClick={() => void squadChat(crew.id)}>Chat</button><button className="fc-btn-secondary" onClick={() => void shareSquad(crew.inviteCode)}>Invite</button><button className="fc-btn-secondary" onClick={() => void supabase.from("squad_members").delete().eq("squad_id", crew.id).eq("user_id", user?.id ?? "").then(({ error }) => { if (error) toast.error(error.message); else void refresh(); })}>Leave</button></div></div>{[...crew.members].sort((a, b) => b.weeklyXp - a.weeklyXp).map((member, index) => <div key={member.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}><span style={{ ...F.num, width: 24 }}>{index + 1}</span><span style={{ flex: 1 }}><strong style={{ display: "block" }}>{member.name}{member.isUser ? " (You)" : ""}</strong><span style={F.sub}>{member.streak ?? 0}-day streak</span></span><strong style={F.data}>{member.weeklyXp} XP</strong></div>)}</section>)}
        </>}

        {segment === "activity" && <section style={card}><h2 style={{ ...F.title, fontSize: 20, margin: 0 }}>Real activity</h2><p style={{ ...F.sub, margin: 0 }}>Only safe event updates from you and accepted friends appear here.</p>{social.feed.length === 0 ? <EmptyState title="No activity yet" message="Finished workouts and 4 Cores milestones will appear here." /> : social.feed.map((item) => <article key={item.id} style={{ padding: "14px 0", borderTop: "1px solid var(--fc-border)" }}><strong>{item.authorName}</strong><div style={{ ...F.body, marginTop: 4 }}>{item.headline}</div><time style={F.sub} dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time></article>)}</section>}
      </div></div>

      <AddFriendsSheet open={addFriendsOpen} onClose={() => setAddFriendsOpen(false)} inviteCode={inviteCode} friendCode={friendCode} onChanged={() => void refresh()} />
      <Sheet open={Boolean(selectedFriend)} onClose={() => setSelectedFriend(null)} title={selectedFriend?.name ?? "Friend"}>
        {selectedFriend && <div style={{ display: "flex", flexDirection: "column", gap: 12 }}><div style={{ padding: 14, borderRadius: 12, background: "var(--fc-surface-2)" }}><strong>{selectedFriend.name}</strong><div style={F.sub}>{selectedFriend.streak}-day streak · {selectedFriend.weeklyXp} weekly XP</div></div><p style={{ ...F.sub, margin: 0 }}>No food, body, workout or Coach data is shared.</p><button className="fc-btn" onClick={() => { if (selectedFriend) void openDm(selectedFriend.id); }}>Message</button><button className="fc-btn-secondary" onClick={() => setReportOpen(true)}>Report {selectedFriend.name}</button><button className="fc-btn-secondary" style={{ borderColor: "var(--fc-danger)", color: "var(--fc-danger)" }} onClick={() => { if (window.confirm(`Block ${selectedFriend.name}? They will no longer appear in your social views.`)) void blockRealPerson(selectedFriend.id).then(() => { setSelectedFriend(null); toast.success("Person blocked"); return refresh(); }); }}>Block {selectedFriend.name}</button></div>}
      </Sheet>
      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} title={`Report ${selectedFriend?.name ?? "friend"}`}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>What happened?</span><textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} rows={4} style={{ borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: 12, fontSize: 16, fontFamily: "inherit" }} /></label><button className="fc-btn" disabled={!reportDetails.trim() || !selectedFriend} onClick={() => { if (!selectedFriend) return; void reportRealPerson(selectedFriend.id, "Friend behaviour", reportDetails.trim()).then(() => { setReportOpen(false); setReportDetails(""); toast.success("Report sent for review"); }); }}>Send report</button>
      </Sheet>
    </div>
  );
}
