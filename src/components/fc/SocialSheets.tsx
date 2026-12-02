import { useState } from "react";
import { toast } from "sonner";
import { HexBadge } from "./GameVisuals";
import { Chip, F, Sheet, card } from "./ui";
import { BADGES } from "@/lib/fc/game";
import { crewActiveCount, crewStreakQualified, type ChallengeType, type Crew, type ReactionKey, type SocialPerson } from "@/lib/fc/social";
import { useDemo } from "@/lib/fc/store";

export function ReactionIcon({ kind }: { kind: ReactionKey }) {
  if (kind === "highFive") {
    return (
      <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8l-1.3-1.3a2 2 0 0 0-2.8 2.8L7 21h9a4 4 0 0 0 4-4v-6a2 2 0 0 0-2 0z" />
      </svg>
    );
  }
  if (kind === "fire") {
    return (
      <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 2c.5 3.5-2 5.5-2 8.5a3.5 3.5 0 0 0 7 0c0-2-1-3.5-1.5-4.5 2 1.5 3.5 4 3.5 7a7 7 0 1 1-14 0c0-3.5 2-6.5 7-11z" />
      </svg>
    );
  }
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 17c-1.5-2-1-6 1-8l3-2 2 2-1.5 2.5h4.5a4 4 0 0 1 4 4v1.5a3 3 0 0 1-3 3H9a4 4 0 0 1-3-3z" />
    </svg>
  );
}

export function FriendProfileCard({
  person,
  onChallenge,
  onTrainTogether,
  onBlocked,
}: {
  person: SocialPerson;
  onChallenge: (p: SocialPerson) => void;
  onTrainTogether: (p: SocialPerson) => void;
  onBlocked: () => void;
}) {
  const s = useDemo();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <section style={{ ...card, gap: 16 }} aria-label={`${person.name} profile`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <span style={{ width: 52, height: 52, borderRadius: 999, background: "#5802ae", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontSize: 16, fontWeight: 700, flexShrink: 0 }}>
            {person.initials}
          </span>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ ...F.title, fontSize: 22, margin: 0 }}>{person.name}</h3>
            <div style={F.sub}>
              {person.handle}
              {person.privacy.shareLevel ? ` · Level ${person.level} ${person.title}` : ""}
            </div>
          </div>
        </div>
        <div style={{ position: "relative" }}>
          <button
            type="button"
            aria-label="More options"
            onClick={() => setMenuOpen((v) => !v)}
            className="fc-btn-secondary"
            style={{ width: 48, height: 48, padding: 0 }}
          >
            •••
          </button>
          {menuOpen && (
            <div style={{ position: "absolute", right: 0, top: 52, zIndex: 20, minWidth: 168, background: "var(--fc-surface)", border: "1px solid var(--fc-border-strong)", borderRadius: 12, padding: 6, boxShadow: "0 12px 30px rgba(0,0,0,0.22)", display: "flex", flexDirection: "column", gap: 4 }}>
              <button
                type="button"
                className="fc-row-btn"
                style={{ minHeight: 48, borderRadius: 8, fontSize: 14, fontWeight: 600 }}
                onClick={() => {
                  s.reportPerson(person.id);
                  setMenuOpen(false);
                  toast.success(`Reported ${person.name}`);
                }}
              >
                Report
              </button>
              <button
                type="button"
                className="fc-row-btn"
                style={{ minHeight: 48, borderRadius: 8, fontSize: 14, fontWeight: 600, color: "var(--fc-danger)" }}
                onClick={() => {
                  s.blockPerson(person.id);
                  setMenuOpen(false);
                  toast.success(`Blocked ${person.name}`);
                  onBlocked();
                }}
              >
                Block
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {person.privacy.shareStreak && <Chip color="#5802ae">{person.streak}d streak</Chip>}
        <Chip color="#4a4a4a">{person.badges.length} badges</Chip>
        {person.mutualCrews.map((c) => <Chip key={c} color="#4a4a4a">{c}</Chip>)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <button type="button" className="fc-btn" onClick={() => onChallenge(person)}>Challenge</button>
        <button type="button" className="fc-btn-secondary" onClick={() => onTrainTogether(person)}>Train together</button>
      </div>

      {person.badges.length > 0 && (
        <div>
          <div style={{ ...F.label, marginBottom: 8 }}>Badges earned</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {person.badges.slice(0, 6).map((bid) => {
              const def = BADGES.find((b) => b.id === bid);
              return <HexBadge key={bid} earned size={42} label={def?.name ?? bid} />;
            })}
          </div>
        </div>
      )}

      {person.privacy.shareWorkouts && person.recentWorkouts.length > 0 && (
        <div>
          <div style={F.label}>Recent shared workouts</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
            {person.recentWorkouts.map((w) => <div key={w} style={F.sub}>{w}</div>)}
          </div>
        </div>
      )}

      {person.privacy.sharePrs && person.recentPrs.length > 0 && (
        <div>
          <div style={F.label}>Recent PRs</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
            {person.recentPrs.map((pr) => <div key={pr} style={{ ...F.sub, color: "var(--fc-text)", fontWeight: 600 }}>{pr}</div>)}
          </div>
        </div>
      )}
    </section>
  );
}

export function CreateChallengeSheet({
  open,
  friend,
  onClose,
}: {
  open: boolean;
  friend: SocialPerson | null;
  onClose: () => void;
}) {
  const s = useDemo();
  const [type, setType] = useState<ChallengeType>("duel");
  const [lengthDays, setLengthDays] = useState(7);

  if (!friend) return null;

  const send = () => {
    const id = s.createChallenge({
      type,
      friend,
      lengthDays,
      ...(type === "goal" ? { target: 20 } : {}),
    });
    toast.success(`Challenge sent to ${friend.name.split(" ")[0]}`);
    onClose();
    window.setTimeout(() => {
      useDemo.getState().acceptPendingChallenge(id);
      toast.success(`${friend.name.split(" ")[0]} accepted your challenge`);
    }, 900);
  };

  return (
    <Sheet open={open} onClose={onClose} title={`Challenge ${friend.name.split(" ")[0]}`}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={F.label}>Challenge type</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(
            [
              ["duel", "1v1 XP duel", "Most XP this week. Winner gets +50 XP, no points."],
              ["goal", "Goal challenge", "Hit 20 sessions together with up to 10 friends."],
              ["streak_together", "Streak together", "Shared streak. Both must show up each day."],
            ] as const
          ).map(([id, title, desc]) => (
            <button
              key={id}
              type="button"
              aria-pressed={type === id}
              onClick={() => setType(id)}
              style={{
                padding: 14,
                borderRadius: 12,
                border: type === id ? "2px solid var(--fc-accent-text)" : "1px solid var(--fc-border)",
                background: type === id ? "var(--fc-accent-soft)" : "var(--fc-surface)",
                color: "var(--fc-text)",
                textAlign: "left",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 16 }}>{title}</div>
              <div style={{ ...F.sub, marginTop: 2 }}>{desc}</div>
            </button>
          ))}
        </div>

        <div style={F.label}>Length</div>
        <div style={{ display: "flex", gap: 8 }}>
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              className="fc-btn-secondary"
              aria-pressed={lengthDays === d}
              style={{
                flex: 1,
                borderColor: lengthDays === d ? "var(--fc-accent-text)" : undefined,
                background: lengthDays === d ? "var(--fc-accent-soft)" : undefined,
              }}
              onClick={() => setLengthDays(d)}
            >
              {d === 7 ? "1 week" : d === 14 ? "2 weeks" : "30 days"}
            </button>
          ))}
        </div>

        <button type="button" className="fc-btn" onClick={send}>Send challenge</button>
      </div>
    </Sheet>
  );
}

export function TrainTogetherSheet({
  open,
  initialFriend,
  sessionId,
  sessionTitle,
  onClose,
}: {
  open: boolean;
  initialFriend?: SocialPerson | null;
  sessionId: string;
  sessionTitle: string;
  onClose: () => void;
}) {
  const s = useDemo();
  const [friendId, setFriendId] = useState<string>(initialFriend?.id ?? s.social.friends[0]?.id ?? "");
  const [mode, setMode] = useState<"in_person" | "remote">("in_person");

  const chosen = s.social.friends.find((f) => f.id === (initialFriend?.id ?? friendId)) ?? s.social.friends[0];

  const invite = () => {
    if (!chosen) return;
    const id = s.startTrainTogether({ friend: chosen, sessionId, sessionTitle, mode });
    toast.success(`Invited ${chosen.name.split(" ")[0]} to ${sessionTitle}`);
    onClose();
    window.setTimeout(() => {
      useDemo.getState().completeTrainTogether(id);
      toast.success(`${chosen.name.split(" ")[0]} finished ${sessionTitle} (+20 XP)`);
    }, 1200);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Train together">
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <p style={{ ...F.sub, margin: 0 }}>
          Both log your own sets for {sessionTitle}. When you both finish, a shared card posts to the feed and each earns +20 XP.
        </p>
        {!initialFriend && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={F.label}>Choose a friend</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {s.social.friends.slice(0, 6).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="fc-btn-secondary"
                  style={{
                    height: 48,
                    padding: "0 14px",
                    borderColor: chosen?.id === f.id ? "var(--fc-accent-text)" : undefined,
                    background: chosen?.id === f.id ? "var(--fc-accent-soft)" : undefined,
                  }}
                  onClick={() => setFriendId(f.id)}
                >
                  {f.name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={F.label}>How are you training?</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {(
            [
              ["in_person", "In person"],
              ["remote", "Remotely"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="fc-btn-secondary"
              style={{
                borderColor: mode === id ? "var(--fc-accent-text)" : undefined,
                background: mode === id ? "var(--fc-accent-soft)" : undefined,
              }}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="fc-btn" disabled={!chosen} onClick={invite}>
          Send invite
        </button>
      </div>
    </Sheet>
  );
}

export function CrewDetailCard({ crew }: { crew: Crew }) {
  const active = crewActiveCount(crew);
  const needed = Math.ceil(crew.members.length / 2);
  const qualified = crewStreakQualified(crew);
  const ranked = [...crew.members].sort((a, b) => b.weeklyXp - a.weeklyXp);

  const copyInvite = async () => {
    const link = `https://demo.4corefuel.com/invite/${crew.inviteCode}`;
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(link);
      toast.success("Group invite link copied");
    } catch {
      toast.success(`Group code: ${crew.inviteCode}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <section style={{ ...card, background: "#000000", color: "#ffffff", border: "1px solid rgba(255,255,255,0.14)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ ...F.label, color: "#e5d4ff" }}>Group · {crew.members.length} of {crew.maxMembers}</span>
          <span style={{ ...F.data, color: "#d8d8d8", border: "1px dashed rgba(255,255,255,0.28)", borderRadius: 999, padding: "4px 10px" }}>
            {crew.partnerBadgeSlot ?? "Gym partner slot"}
          </span>
        </div>
        <h3 style={{ ...F.title, fontSize: 28, margin: 0 }}>{crew.name}</h3>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", ...F.subDark }}>
          <span>Group streak: <strong style={{ color: "#ffffff" }}>{crew.streakDays} days</strong></span>
          <span>Today: <strong style={{ color: "#ffffff" }}>{active} of {crew.members.length} active</strong> (needs {needed})</span>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <Chip color={qualified ? "#5802ae" : "#d8d8d8"} dark>{qualified ? "Group streak secured today" : `${needed - active} more needed today`}</Chip>
          <button type="button" className="fc-btn-light" style={{ height: 48, padding: "0 16px", fontSize: 14 }} onClick={() => void copyInvite()}>
            Share invite link
          </button>
        </div>
      </section>

      <section style={{ ...card, padding: 0, gap: 0, overflow: "hidden" }} aria-label="Group leaderboard">
        <div style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={F.label}>Group weekly XP</span>
          <span style={F.sub}>Demo members</span>
        </div>
        {ranked.map((m, idx) => (
          <div
            key={m.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 16px",
              borderTop: "1px solid var(--fc-border)",
              background: m.isUser ? "var(--fc-accent-soft)" : "transparent",
            }}
          >
            <span style={{ ...F.data, width: 24, fontWeight: 700, color: "var(--fc-text-muted)" }}>{idx + 1}</span>
            <span style={{ width: 34, height: 34, borderRadius: 999, background: m.isUser ? "#5802ae" : "var(--fc-surface-2)", color: m.isUser ? "#ffffff" : "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{m.initials}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: m.isUser ? 700 : 600, fontSize: 15 }}>{m.name}</div>
              <div style={{ ...F.sub, fontSize: 13 }}>{m.activeToday ? "Active today" : "Not logged yet"}</div>
            </div>
            <span style={{ ...F.data, fontWeight: 700 }}>{m.weeklyXp} XP</span>
          </div>
        ))}
      </section>
    </div>
  );
}