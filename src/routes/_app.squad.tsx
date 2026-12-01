import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AddFriendsSheet } from "@/components/fc/AddFriendsSheet";
import { FourMark } from "@/components/fc/Brand";
import { FirstRunTip, InfoButton } from "@/components/fc/Help";
import { HexBadge, IntroCard, LeagueTierBadge, QuestHexTick, leagueHeaderStyle } from "@/components/fc/GameVisuals";
import { CreateChallengeSheet, CrewDetailCard, FriendProfileCard, ReactionIcon, TrainTogetherSheet } from "@/components/fc/SocialSheets";
import { Chip, EmptyState, F, PageHeader, SegmentedControl, Sheet, StreakBadge, body, card } from "@/components/fc/ui";
import { useCoachContext } from "@/lib/fc/coach-context";
import {
  BADGES,
  buildDailyQuests,
  buildWeeklyQuests,
  levelFromXp,
  rankedLeague,
  type BadgeFamily,
} from "@/lib/fc/game";
import {
  friendsLeaderboard,
  visibleFeedItems,
  visibleFriends,
  type ReactionKey,
  type SocialPerson,
} from "@/lib/fc/social";
import { todayKey } from "@/lib/fc/data";
import { pageHead } from "@/lib/fc/head";
import { isUnder16, useDemo } from "@/lib/fc/store";

export const Route = createFileRoute("/_app/squad")({
  head: pageHead("Squad", "Your level, league, friends, challenges and crews with the 4Core squad."),
  component: Squad,
});

type Segment = "league" | "friends" | "challenges";
const BADGE_FAMILIES: BadgeFamily[] = ["Consistency", "Strength", "Fuel", "Explorer", "Social"];
const REACTIONS: Array<{ key: ReactionKey; label: string }> = [
  { key: "highFive", label: "High five" },
  { key: "fire", label: "Fire" },
  { key: "flex", label: "Flex" },
];

function Squad() {
  const s = useDemo();
  const ctx = useCoachContext();
  const rawSeg = s.tabState["/squad"]?.segment;
  const savedSeg: Segment = rawSeg === "friends" || rawSeg === "challenges" || rawSeg === "league" ? rawSeg : rawSeg === "crews" ? "friends" : "league";
  const [segment, setSegmentState] = useState<Segment>(savedSeg);
  const setSegment = (nextSeg: Segment) => {
    setSegmentState(nextSeg);
    s.setTabState("/squad", { segment: nextSeg });
  };
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [addFriendsOpen, setAddFriendsOpen] = useState(false);
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [mobileFriendSheet, setMobileFriendSheet] = useState(false);
  const [challengeFriend, setChallengeFriend] = useState<SocialPerson | null>(null);
  const [trainFriend, setTrainFriend] = useState<SocialPerson | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [crewCode, setCrewCode] = useState("");
  const [selectedCrewId, setSelectedCrewId] = useState<string>(s.social.crews[0]?.id ?? "");

  const game = s.game;
  const social = s.social;
  const under16 = isUnder16(s.dob);
  const lvl = levelFromXp(game.xp);
  const initials = s.name.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2);
  const ranked = rankedLeague(game.leagueMembers);
  const me = ranked.find((m) => m.isUser);
  const tierStyle = leagueHeaderStyle(game.leagueTier);
  const leagueUnlocked = game.activeDays >= 3;
  const today = todayKey();
  const todayLog = s.log.filter((e) => e.date === today);
  const canCount = todayLog.filter((e) => e.kind === "4core").reduce((acc, e) => acc + e.qty, 0);
  const dailyQuests = buildDailyQuests({
    hasBreakfast: todayLog.some((e) => e.kind === "food" && e.meal === "breakfast"),
    hasLunch: todayLog.some((e) => e.kind === "food" && e.meal === "lunch"),
    protein: ctx.consumed.protein,
    proteinTarget: ctx.target.protein,
    waterMl: (s.waterMl[today] ?? 0) + canCount * 330,
    waterTargetMl: ctx.target.waterMl,
    isTrainingDay: s.isTrainingDay,
    workoutLoggedToday: ctx.sessions.loggedToday,
    restDayLogged: s.restDaysLogged.includes(today),
    nextSessionTitle: ctx.sessions.nextSessionTitle,
  });
  const weeklyQuests = buildWeeklyQuests({
    sessionsThisWeek: ctx.sessions.doneThisWeek,
    trainingDaysTarget: s.profile.trainingDays,
    proteinDaysHit: s.weekHistory.filter((d) => d.protein >= ctx.target.protein * 0.9).length + (ctx.consumed.protein >= ctx.target.protein ? 1 : 0),
  });
  const communityPct = Math.min(100, Math.round((game.communityProgress / game.communityTarget) * 100));

  const friends = visibleFriends(social.friends, social.blockedIds);
  const incoming = social.requests.filter((r) => r.direction === "incoming" && !social.blockedIds.includes(r.person.id));
  const outgoing = social.requests.filter((r) => r.direction === "outgoing" && !social.blockedIds.includes(r.person.id));
  const leaderboard = friendsLeaderboard(social.friends, social.blockedIds, { name: s.name, initials, weeklyXp: game.weeklyXp });
  const feed = visibleFeedItems(social.feed, social.friends, social.blockedIds, game.privacy);
  const selectedFriend = friends.find((f) => f.id === selectedFriendId) ?? friends[0] ?? null;
  const liveChallenges = social.challenges.filter((c) => c.status === "live" || c.status === "pending");
  const finishedChallenges = social.challenges.filter((c) => c.status === "finished");
  const selectedCrew = social.crews.find((c) => c.id === selectedCrewId) ?? social.crews[0] ?? null;

  const openFriend = (person: SocialPerson) => {
    setSelectedFriendId(person.id);
    if (typeof window !== "undefined" && window.innerWidth < 600) {
      setMobileFriendSheet(true);
    }
  };

  if (under16) {
    return (
      <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
        <PageHeader title="Squad" />
        <div style={body}>
          <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
            <EmptyState
              title="Squad is for 16 and over"
              message="Friends, feeds, challenges, crews and leagues are locked under 16 to keep younger athletes safe. You still have full tracking, 4Core Coach and non-stim Rewards."
              action={<Link to="/today" className="fc-btn">Back to Today</Link>}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Squad" />
      <SegmentedControl
        ariaLabel="Squad sections"
        value={segment}
        onChange={setSegment}
        options={[
          { id: "league", label: "League" },
          { id: "friends", label: "Friends" },
          { id: "challenges", label: "Challenges" },
        ]}
      />
      <div style={body}>
        <div className="fc-squad-grid">
          <section style={{ ...card, background: "#000000", color: "#ffffff" }} aria-labelledby="you-title">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 52, height: 52, borderRadius: 999, background: "#5802ae", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontSize: 16, fontWeight: 700 }}>{initials}</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <h2 id="you-title" style={{ ...F.title, fontSize: 22, margin: 0 }}>Level {lvl.level} · {lvl.title}</h2>
                  <InfoButton termId="level" dark />
                </div>
              </div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, ...F.data, fontSize: 14 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{lvl.progressXp.toLocaleString("en-GB")} of {lvl.neededXp.toLocaleString("en-GB")} XP<InfoButton termId="xp" dark /></span>
                <span>Level {lvl.level + 1} next</span>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: "#2a2a2a", overflow: "hidden", marginTop: 8 }}>
                <div className="fc-grow" style={{ height: "100%", width: `${lvl.pct}%`, background: "#9b5cff" }} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link to="/streak" className="fc-btn-light" style={{ minHeight: 48, height: 48, padding: "0 16px", fontSize: 14, background: "transparent", color: "#ffffff", border: "1px solid rgba(255,255,255,0.34)" }}>
                <StreakBadge days={game.streakDays} size={16} fontSize={14} color="#ffffff" />
              </Link>
              <button
                type="button"
                className="fc-btn-light"
                style={{ minHeight: 48, height: 48, padding: "0 16px", fontSize: 14, background: "transparent", color: "#ffffff", border: "1px solid rgba(255,255,255,0.34)" }}
                onClick={() => setBadgesOpen(true)}
              >
                {game.badges.length} badges
              </button>
            </div>
          </section>
          <FirstRunTip id="tip-squad" text="Weekly XP leagues, friends, crews and challenges live here." />

          <div key={segment} className="fc-seg-panel" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {segment === "league" && !game.privacy.leagues && (
              <EmptyState
                title="Leagues are switched off"
                message="Turn weekly leagues back on in Privacy and sharing whenever you want."
                action={<Link to="/profile" search={{ view: "privacy" }} className="fc-btn">Privacy and sharing</Link>}
              />
            )}

            {segment === "league" && game.privacy.leagues && !leagueUnlocked && (
              <EmptyState
                title="Leagues unlock after 3 active days"
                message={`You have ${game.activeDays} of 3 active days. Keep logging to join Bronze league.`}
                action={<Link to="/today" className="fc-btn">Back to Today</Link>}
              />
            )}

            {segment === "league" && game.privacy.leagues && leagueUnlocked && (
              <>
                {!game.seenIntros.includes("leagues") && (
                  <IntroCard
                    title="Weekly leagues unlocked"
                    body="Ranked by weekly XP only, never weight or calories. Top 7 move up every Sunday at 20:00."
                    onDismiss={() => s.dismissIntro("leagues")}
                  />
                )}

                {game.sundayResult && !game.sundayResult.seen && game.sundayResult.outcome !== "promoted" && (
                  <section style={card}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <span style={F.label}>Sunday league result</span>
                      <Chip color="#4a4a4a">#{game.sundayResult.rank}</Chip>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>
                      {game.sundayResult.outcome === "stayed"
                        ? `Stayed in ${game.sundayResult.toTier} league.`
                        : `Moved to ${game.sundayResult.toTier} league for this week.`}
                    </div>
                    <button type="button" className="fc-btn-secondary" style={{ alignSelf: "flex-start" }} onClick={() => s.dismissSundayResult()}>
                      Dismiss
                    </button>
                  </section>
                )}

                <section style={{ ...card, gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <LeagueTierBadge tier={game.leagueTier} size={44} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <h3 style={{ ...F.title, fontSize: 22, margin: 0 }}>{game.leagueTier} league</h3>
                          <InfoButton termId="leagues" />
                        </div>
                      </div>
                      <div style={{ ...F.sub, marginTop: 2 }}>
                        #{me?.rank ?? 6} of {ranked.length} · {game.weeklyXp.toLocaleString("en-GB")} weekly XP
                      </div>
                    </div>
                  </div>
                </section>

                <section style={{ ...card, padding: 0, gap: 0, overflow: "hidden" }} aria-label="League standings">
                  {ranked.map((member) => {
                    const showPromoHeader = member.rank === 1;
                    const showSafeHeader = member.rank === 8;
                    const showDemoteHeader = member.rank === ranked.length - 4 && game.leagueTier !== "Bronze";
                    const ptsBadge = member.rank === 1 ? "+30 pts" : member.rank === 2 ? "+20 pts" : member.rank === 3 ? "+10 pts" : null;
                    return (
                      <div key={member.id}>
                        {showPromoHeader && (
                          <div style={{ padding: "8px 16px", background: "var(--fc-accent-soft)", color: "var(--fc-accent-text)", ...F.data, fontWeight: 700 }}>
                            Promotion zone · Top 7 move up
                          </div>
                        )}
                        {showSafeHeader && (
                          <div style={{ padding: "8px 16px", background: "var(--fc-surface-2)", color: "var(--fc-text-muted)", ...F.data, fontWeight: 600 }}>
                            Safe zone
                          </div>
                        )}
                        {showDemoteHeader && (
                          <div style={{ padding: "8px 16px", background: "var(--fc-danger-bg)", color: "var(--fc-danger)", ...F.data, fontWeight: 700 }}>
                            Demotion zone · Bottom 5 move down
                          </div>
                        )}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: "11px 16px",
                            borderTop: "1px solid var(--fc-border)",
                            background: member.isUser ? "var(--fc-accent-soft)" : "transparent",
                          }}
                        >
                          <span style={{ ...F.data, width: 28, fontWeight: 800, color: member.rank <= 7 ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}>
                            {member.rank}
                          </span>
                          <span style={{ width: 34, height: 34, borderRadius: 999, background: member.isUser ? "#5802ae" : "var(--fc-surface-2)", color: member.isUser ? "#ffffff" : "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700, flexShrink: 0 }}>
                            {member.initials}
                          </span>
                          <span style={{ flex: 1, minWidth: 0, fontWeight: member.isUser ? 700 : 600, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {member.name}
                          </span>
                          {ptsBadge && <Chip color="#5802ae">{ptsBadge}</Chip>}
                          <span style={{ ...F.data, fontWeight: 700, fontSize: 14 }}>{member.weeklyXp} XP</span>
                        </div>
                      </div>
                    );
                  })}
                </section>
              </>
            )}

            {segment === "friends" && (
              <>
              <div className="fc-squad-split">
                <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
                  <section style={card}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <div>
                        <h3 style={{ ...F.title, fontSize: 20, margin: 0 }}>Friends ({friends.length})</h3>
                        <p style={{ ...F.sub, margin: "4px 0 0" }}>Demo people. Food and body data are never shared.</p>
                      </div>
                      <button type="button" className="fc-btn" onClick={() => setAddFriendsOpen(true)}>Add friends</button>
                    </div>

                    {incoming.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <span style={F.label}>Friend requests ({incoming.length})</span>
                        {incoming.map((req) => (
                          <div key={req.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 12, borderRadius: 12, background: "var(--fc-accent-soft)", border: "1px solid var(--fc-accent-text)", flexWrap: "wrap" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span style={{ width: 38, height: 38, borderRadius: 999, background: "#5802ae", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{req.person.initials}</span>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 15 }}>{req.person.name}</div>
                                <div style={F.sub}>{req.person.handle} · Level {req.person.level}</div>
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                              <button type="button" className="fc-btn" style={{ height: 48, padding: "0 14px", fontSize: 14 }} onClick={() => { s.acceptFriendRequest(req.id); toast.success(`${req.person.name} added`); }}>Accept</button>
                              <button type="button" className="fc-btn-secondary" style={{ height: 48, padding: "0 14px", fontSize: 14 }} onClick={() => { s.declineFriendRequest(req.id); toast.success("Request declined"); }}>Decline</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {outgoing.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <span style={F.label}>Sent requests ({outgoing.length})</span>
                        {outgoing.map((req) => (
                          <div key={req.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: "1px solid var(--fc-border)" }}>
                            <span style={{ fontWeight: 600, fontSize: 15 }}>{req.person.name} ({req.person.handle})</span>
                            <Chip color="#4a4a4a">Pending</Chip>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      {friends.map((fr) => (
                        <button
                          key={fr.id}
                          type="button"
                          className="fc-row-btn"
                          onClick={() => openFriend(fr)}
                          style={{
                            borderTop: "1px solid var(--fc-border)",
                            borderRadius: 10,
                            padding: "12px 8px",
                            background: selectedFriend?.id === fr.id ? "var(--fc-accent-soft)" : "transparent",
                          }}
                        >
                          <span style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                            <span style={{ width: 40, height: 40, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700, flexShrink: 0 }}>{fr.initials}</span>
                            <span style={{ minWidth: 0 }}>
                              <span style={{ display: "block", fontWeight: 700, fontSize: 16 }}>{fr.name}</span>
                              <span style={{ ...F.sub, display: "inline-flex", alignItems: "center", gap: 6 }}>
                                <span>Level {fr.level} ·</span>
                                <StreakBadge days={fr.streak} size={14} fontSize={13} />
                              </span>
                            </span>
                          </span>
                          <span aria-hidden style={{ fontSize: 20, color: "var(--fc-text-muted)" }}>›</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section style={card} aria-labelledby="fr-lb-title">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h3 id="fr-lb-title" style={{ ...F.title, fontSize: 18, margin: 0 }}>Friends top 5</h3>
                      <span style={F.sub}>Weekly XP</span>
                    </div>
                    <div>
                      {leaderboard.map((row) => (
                        <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                          <span style={{ ...F.data, width: 22, fontWeight: 800, color: row.rank === 1 ? "var(--fc-accent-text)" : "var(--fc-text-muted)" }}>{row.rank}</span>
                          <span style={{ width: 32, height: 32, borderRadius: 999, background: row.isUser ? "#5802ae" : "var(--fc-surface-2)", color: row.isUser ? "#ffffff" : "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{row.initials}</span>
                          <span style={{ flex: 1, fontWeight: row.isUser ? 700 : 600, fontSize: 15 }}>{row.name}</span>
                          <span style={{ ...F.data, fontWeight: 700 }}>{row.weeklyXp} XP</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
                  {selectedFriend && (
                    <div className="fc-desktop-only">
                      <FriendProfileCard
                        person={selectedFriend}
                        onChallenge={(p) => setChallengeFriend(p)}
                        onTrainTogether={(p) => setTrainFriend(p)}
                        onBlocked={() => setSelectedFriendId(null)}
                      />
                    </div>
                  )}

                  <section style={card} aria-labelledby="feed-title">
                    <h3 id="feed-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>Activity feed</h3>
                    {feed.length === 0 ? (
                      <p style={{ ...F.sub, margin: 0 }}>No shared activity yet.</p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        {feed.map((item) => (
                          <article key={item.id} style={{ paddingTop: 14, borderTop: "1px solid var(--fc-border)", display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span style={{ width: 36, height: 36, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{item.authorInitials}</span>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 15 }}>{item.authorName}</div>
                                <div style={{ ...F.sub, fontSize: 13 }}>{item.detail}</div>
                              </div>
                            </div>
                            <div style={{ fontWeight: 600, fontSize: 16 }}>{item.headline}</div>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              {REACTIONS.map((rx) => {
                                const active = item.userReactions.includes(rx.key);
                                return (
                                  <button
                                    key={rx.key}
                                    type="button"
                                    aria-label={`${rx.label} (${item.reactions[rx.key]})`}
                                    aria-pressed={active}
                                    onClick={() => s.toggleFeedReaction(item.id, rx.key)}
                                    style={{
                                      minHeight: 48,
                                      padding: "0 12px",
                                      borderRadius: 999,
                                      border: `1px solid ${active ? "var(--fc-accent-text)" : "var(--fc-border-strong)"}`,
                                      background: active ? "var(--fc-accent-soft)" : "var(--fc-surface)",
                                      color: active ? "var(--fc-accent-text)" : "var(--fc-text)",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 6,
                                      ...F.data,
                                      fontWeight: 700,
                                    }}
                                  >
                                    <ReactionIcon kind={rx.key} />
                                    <span>{item.reactions[rx.key]}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
              <div className="fc-squad-split" style={{ marginTop: 8 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <section style={card}>
                    <h3 style={{ ...F.title, fontSize: 20, margin: 0 }}>Your crews</h3>
                    <p style={{ ...F.sub, margin: 0 }}>Groups of up to 20. Crew streak counts when at least half the crew shows up.</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {social.crews.map((crew) => (
                        <button
                          key={crew.id}
                          type="button"
                          className="fc-row-btn"
                          onClick={() => setSelectedCrewId(crew.id)}
                          style={{
                            borderRadius: 12,
                            padding: "12px 10px",
                            background: selectedCrew?.id === crew.id ? "var(--fc-accent-soft)" : "var(--fc-surface-2)",
                          }}
                        >
                          <span>
                            <span style={{ display: "block", fontWeight: 700, fontSize: 16 }}>{crew.name}</span>
                            <span style={{ ...F.sub, display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <span>{crew.members.length} members ·</span>
                              <StreakBadge days={crew.streakDays} size={14} fontSize={13} />
                            </span>
                          </span>
                          <span aria-hidden style={{ fontSize: 20, color: "var(--fc-text-muted)" }}>›</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section style={card}>
                    <h3 style={{ ...F.title, fontSize: 18, margin: 0 }}>Invite a friend</h3>
                    <p style={{ ...F.sub, margin: 0 }}>Share your link so a friend can set up and join your squad.</p>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="fc-btn"
                        onClick={() => {
                          const url = `${window.location.origin}/invite/sam`;
                          if (navigator.share) {
                            void navigator.share({ title: "Join my 4Core squad", url });
                          } else if (navigator.clipboard) {
                            void navigator.clipboard.writeText(url);
                            toast.success("Invite link copied");
                          }
                        }}
                      >
                        Share invite link
                      </button>
                      <Link to="/invite/$code" params={{ code: "sam" }} className="fc-btn-secondary" style={{ height: 48, padding: "0 14px", fontSize: 14 }}>
                        Preview /invite/sam
                      </Link>
                    </div>
                  </section>

                  <section style={card}>
                    <h3 style={{ ...F.title, fontSize: 18, margin: 0 }}>Join a crew</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = s.joinCrewByCode(crewCode);
                        if (res.ok) {
                          toast.success(`Joined ${res.name}`);
                          setCrewCode("");
                        } else {
                          toast.error(res.reason ?? "Could not join crew");
                        }
                      }}
                      style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                    >
                      <input
                        aria-label="Crew invite code"
                        placeholder="Invite code (e.g. LONDON-4C)"
                        value={crewCode}
                        onChange={(e) => setCrewCode(e.target.value)}
                        style={{ flex: "1 1 160px", height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }}
                      />
                      <button type="submit" className="fc-btn">Join</button>
                    </form>
                  </section>
                </div>
                {selectedCrew && <CrewDetailCard crew={selectedCrew} />}
              </div>
              </>
            )}

            {segment === "challenges" && (
              <>
                <section style={card} aria-labelledby="live-challenges-title">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <h3 id="live-challenges-title" style={{ ...F.title, fontSize: 20, margin: 0 }}>Live challenges</h3>
                    {friends[0] && (
                      <button type="button" className="fc-btn-secondary" style={{ height: 48, padding: "0 14px", fontSize: 14 }} onClick={() => setChallengeFriend(friends[0]!)}>
                        New challenge
                      </button>
                    )}
                  </div>
                  {liveChallenges.length === 0 ? (
                    <p style={{ ...F.sub, margin: 0 }}>No live challenge right now. Pick a friend to start a 1v1 XP duel, goal or shared streak.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {liveChallenges.map((ch) => (
                        <div key={ch.id} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--fc-border)", background: "var(--fc-surface-2)", display: "flex", flexDirection: "column", gap: 10 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 700, fontSize: 16 }}>{ch.title}</span>
                            <Chip color="#5802ae">{ch.status === "pending" ? "Waiting" : "Live"}</Chip>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", ...F.data, fontSize: 14 }}>
                            <span>You: <strong>{ch.myProgress} {ch.unit}</strong></span>
                            <span>{ch.opponentNames[0]?.split(" ")[0]}: <strong>{ch.opponentProgress} {ch.unit}</strong></span>
                          </div>
                          <div style={{ height: 8, borderRadius: 999, background: "var(--fc-track)", overflow: "hidden" }}>
                            <div className="fc-grow" style={{ height: "100%", width: `${Math.min(100, Math.round((ch.myProgress / Math.max(1, ch.myProgress + ch.opponentProgress)) * 100))}%`, background: "var(--fc-accent-text)" }} />
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span style={F.sub}>Winner +50 XP · Finisher +20 XP · No points</span>
                            {ch.status === "live" && (
                              <button
                                type="button"
                                className="fc-btn-secondary"
                                style={{ height: 48, padding: "0 14px", fontSize: 14 }}
                                onClick={() => {
                                  const res = s.finishChallenge(ch.id);
                                  toast.success(res.won ? `Won challenge (+${res.xpBonus} XP)` : `Finished challenge (+${res.xpBonus} XP)`);
                                }}
                              >
                                Finish (demo)
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {finishedChallenges.length > 0 && (
                    <div>
                      <button
                        type="button"
                        className="fc-btn-secondary"
                        style={{ width: "100%", justifyContent: "space-between" }}
                        aria-expanded={historyOpen}
                        onClick={() => setHistoryOpen((v) => !v)}
                      >
                        <span>Finished history ({finishedChallenges.length})</span>
                        <span>{historyOpen ? "Hide" : "Show"}</span>
                      </button>
                      {historyOpen && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                          {finishedChallenges.map((ch) => (
                            <div key={ch.id} style={{ padding: 12, borderRadius: 12, border: "1px solid var(--fc-border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 15 }}>{ch.title}</div>
                                <div style={F.sub}>You {ch.myProgress} vs {ch.opponentProgress} {ch.unit}</div>
                              </div>
                              <Chip color={ch.winnerId === "self" ? "#5802ae" : "#4a4a4a"}>{ch.winnerId === "self" ? "Winner" : "Finished"}</Chip>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                <section style={{ ...card, background: "#5802ae", color: "#ffffff", border: 0 }}>
                  <span style={{ ...F.label, color: "#e5d4ff" }}>Monthly community challenge</span>
                  <h3 style={{ ...F.brand, fontSize: 32, margin: 0 }}>25,000 sessions together.</h3>
                  <p style={{ ...F.body, color: "#f5eeff", margin: 0 }}>
                    When the 4Core squad hits this shared goal, 4Core makes a donation to the 4Core Foundation to back community youth training.
                  </p>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", ...F.data, fontSize: 14, color: "#ffffff" }}>
                      <span>{game.communityProgress.toLocaleString("en-GB")} sessions</span>
                      <span>{communityPct}%</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: "rgba(255,255,255,0.24)", overflow: "hidden", marginTop: 6 }}>
                      <div className="fc-grow" style={{ height: "100%", width: `${communityPct}%`, background: "#ffffff" }} />
                    </div>
                  </div>
                </section>

                <section style={card}>
                  <h3 style={{ ...F.title, fontSize: 20, margin: 0 }}>Daily quests</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {dailyQuests.map((q) => (
                      <div key={q.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          <QuestHexTick done={q.done} size={20} />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 16 }}>{q.title}</div>
                            <div style={F.sub}>{q.detail}</div>
                          </div>
                        </div>
                        <Chip color={q.done ? "#5802ae" : "#4a4a4a"}>{q.done ? "+20 XP" : "20 XP"}</Chip>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={card}>
                  <h3 style={{ ...F.title, fontSize: 20, margin: 0 }}>Weekly quests</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {weeklyQuests.map((wq) => (
                      <div key={wq.id} style={{ padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                          <span style={{ fontWeight: 700, fontSize: 16 }}>{wq.title}</span>
                          <Chip color={wq.done ? "#5802ae" : "#4a4a4a"}>{wq.progress} / {wq.target}</Chip>
                        </div>
                        <div style={{ height: 8, borderRadius: 999, background: "var(--fc-track)", overflow: "hidden", marginTop: 8 }}>
                          <div className="fc-grow" style={{ height: "100%", width: `${Math.round((wq.progress / wq.target) * 100)}%`, background: "var(--fc-accent-text)" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </div>
      <Sheet open={badgesOpen} onClose={() => setBadgesOpen(false)} title={`Badges (${game.badges.length} of ${BADGES.length})`}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {game.badges.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
              <FourMark size={44} color="var(--fc-text)" style={{ opacity: 0.1 }} />
              <p style={{ ...F.body, margin: 0 }}>Your first badge unlocks as soon as you finish a workout or 7-day streak.</p>
            </div>
          ) : null}
          {BADGE_FAMILIES.map((family) => {
            const items = BADGES.filter((b) => b.family === family);
            return (
              <div key={family}>
                <div style={{ ...F.label, marginBottom: 10 }}>{family}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
                  {items.map((badge) => {
                    const earned = game.badges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          border: `1px solid ${earned ? "var(--fc-accent-text)" : "var(--fc-border)"}`,
                          background: earned ? "var(--fc-accent-soft)" : "var(--fc-surface-2)",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                          gap: 8,
                        }}
                      >
                        <HexBadge earned={earned} size={52} label={`${badge.name}, ${earned ? "earned" : "locked"}`} />
                        <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.25 }}>{badge.name}</div>
                        <div style={{ ...F.sub, fontSize: 13 }}>{badge.how}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Sheet>
      <Sheet open={mobileFriendSheet && Boolean(selectedFriend)} onClose={() => setMobileFriendSheet(false)} title={selectedFriend?.name ?? "Friend"}>
        {selectedFriend && (
          <FriendProfileCard
            person={selectedFriend}
            onChallenge={(p) => { setMobileFriendSheet(false); setChallengeFriend(p); }}
            onTrainTogether={(p) => { setMobileFriendSheet(false); setTrainFriend(p); }}
            onBlocked={() => { setMobileFriendSheet(false); setSelectedFriendId(null); }}
          />
        )}
      </Sheet>
      <AddFriendsSheet open={addFriendsOpen} onClose={() => setAddFriendsOpen(false)} />
      <CreateChallengeSheet open={Boolean(challengeFriend)} friend={challengeFriend} onClose={() => setChallengeFriend(null)} />
      <TrainTogetherSheet
        open={Boolean(trainFriend)}
        initialFriend={trainFriend}
        sessionId={ctx.sessions.nextSessionId}
        sessionTitle={ctx.sessions.nextSessionTitle}
        onClose={() => setTrainFriend(null)}
      />
    </div>
  );
}
