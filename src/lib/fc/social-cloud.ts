import { supabase } from "@/integrations/supabase/client";
import { freshSocialState, type Crew, type FeedItem, type SocialPerson, type SocialState } from "./social";

function limitedPerson(id: string, firstName: string, streak: number, weeklyXp: number): SocialPerson {
  return {
    id,
    name: firstName,
    handle: "",
    initials: firstName.slice(0, 1).toUpperCase(),
    level: 0,
    title: "",
    streak,
    weeklyXp,
    badges: [],
    recentWorkouts: [],
    recentPrs: [],
    mutualCrews: [],
    activeToday: false,
    privacy: { visibility: "friends", leagues: false, shareWorkouts: false, sharePrs: false, shareStreak: true, shareLevel: false },
  };
}

export type RealSocialData = {
  social: SocialState;
  inviteCode: string;
  friendCode: string;
  socialEnabled: boolean;
};

export async function loadRealSocial(userId: string): Promise<RealSocialData> {
  const { data: profile, error: profileError } = await supabase.from("profiles").select("friend_code,invite_code,social_enabled").eq("id", userId).single();
  if (profileError) throw new Error(profileError.message);
  const base = freshSocialState(`@${profile.friend_code.toLowerCase()}`);
  const [{ data: friendRows, error: friendError }, { data: squadRows, error: squadError }, { data: activityRows }] = await Promise.all([
    supabase.rpc("get_friend_list"),
    supabase.rpc("get_squad_list"),
    supabase.rpc("get_social_activity"),
  ]);
  if (friendError) throw new Error(friendError.message);
  if (squadError) throw new Error(squadError.message);

  const friends: SocialPerson[] = [];
  const requests: SocialState["requests"] = [];
  for (const row of friendRows ?? []) {
    const person = limitedPerson(row.user_id, row.first_name, row.streak ?? 0, row.weekly_xp ?? 0);
    if (row.status === "accepted") friends.push(person);
    else requests.push({ id: row.friendship_id, direction: row.incoming ? "incoming" : "outgoing", person, createdAt: new Date().toISOString() });
  }

  const crews: Crew[] = [];
  for (const squad of squadRows ?? []) {
    const { data: memberRows, error } = await supabase.rpc("get_squad_members", { _squad_id: squad.id });
    if (error) throw new Error(error.message);
    crews.push({
      id: squad.id,
      name: squad.name,
      inviteCode: squad.invite_code,
      maxMembers: 20,
      partnerBadgeSlot: null,
      streakDays: 0,
      members: (memberRows ?? []).map((member) => ({ id: member.user_id, name: member.first_name, initials: member.first_name.slice(0, 1).toUpperCase(), weeklyXp: member.weekly_xp ?? 0, activeToday: (member.streak ?? 0) > 0, streak: member.streak ?? 0, isUser: member.user_id === userId })),
    });
  }

  const feed: FeedItem[] = (activityRows ?? []).map((row) => ({
    id: row.id,
    authorId: row.user_id,
    authorName: row.first_name,
    authorInitials: row.first_name.slice(0, 1).toUpperCase(),
    kind: row.event_type === "personal_record" ? "pr" : row.event_type === "streak_milestone" ? "streak" : row.event_type === "core_closed" ? "perfect_day" : "workout",
    headline: row.label,
    detail: "Shared with friends",
    createdAt: row.created_at,
    reactions: { highFive: 0, fire: 0, flex: 0 },
    userReactions: [],
  }));

  return { social: { ...base, friends, requests, crews, feed }, inviteCode: profile.invite_code, friendCode: profile.friend_code, socialEnabled: profile.social_enabled };
}

export async function acceptRealFriend(friendshipId: string) {
  const { error } = await supabase.from("friendships").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("id", friendshipId).eq("addressee_id", (await supabase.auth.getUser()).data.user?.id ?? "");
  if (error) throw new Error(error.message);
}

export async function declineRealFriend(friendshipId: string) {
  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  if (error) throw new Error(error.message);
}

export async function blockRealPerson(userId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required");
  const { error } = await supabase.from("blocks").insert({ blocker_id: user.id, blocked_id: userId });
  if (error) throw new Error(error.message);
}

export async function reportRealPerson(userId: string, reason: string, details: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required");
  const { error } = await supabase.from("reports").insert({ reporter_id: user.id, reported_id: userId, reason, details });
  if (error) throw new Error(error.message);
}
