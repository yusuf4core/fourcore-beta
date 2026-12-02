/**
 * Message safety rules. Pure and shared by the server send path and tests.
 * The local filter runs first; the server then asks Lovable AI to classify anything it lets through.
 */

export type ModerationReason = "hate" | "sexual" | "threat" | "self_harm" | "bullying" | "contact" | "rate_limit" | "locked";
export type ModerationResult =
  | { action: "allow"; text: string; masked: boolean }
  | { action: "block"; reason: ModerationReason; supportive: boolean };

export const BLOCKED_NOTE = "That message wasn't sent. Keep it friendly.";
export const CONTACT_NOTE = "That message wasn't sent. Under 18s can't share phone numbers, emails, handles or links.";
export const RATE_NOTE = "You've sent a lot of messages this hour. Take a breather and try again soon.";
export const SUPPORT_NOTE =
  "That message wasn't sent, but we're here for you. If you're struggling, talk to someone now: Samaritans 116 123 (free, any time), text SHOUT to 85258, or Childline 0800 1111 if you're under 19. In an emergency call 999.";
export const MESSAGES_PER_HOUR = 60;

/** Mild UK swearing: masked, not blocked. */
const MILD = ["fuck", "fucking", "fucked", "shit", "shite", "crap", "piss", "pissed", "bollocks", "arse", "arsehole", "bugger", "bloody", "sod", "twat", "wanker", "prick", "bastard", "dick", "knob", "tosser", "bellend"];

/** Hateful slurs: always blocked. Matched on normalised text, whole words. */
const SLURS = [
  "nigger", "nigga", "niggers", "niggas", "paki", "pakis", "faggot", "faggots", "fag", "fags", "retard", "retards", "spastic", "spaz", "tranny", "trannies",
  "kike", "kikes", "chink", "chinks", "wog", "wogs", "gyppo", "pikey", "pikeys", "coon", "coons", "raghead", "towelhead", "golliwog", "sambo", "dyke",
];

const SELF_HARM = [/\bkill(ing)? my ?self\b/, /\bend(ing)? it all\b/, /\bwant(ed)? to die\b/, /\bsuicid(e|al)\b/, /\bself ?harm(ing)?\b/, /\bcut(ting)? my ?self\b/, /\bkms\b/, /\bdon'?t want to (be here|live)\b/, /\bhurt(ing)? my ?self\b/];
const BULLYING = [/\bkill your ?self\b/, /\bkys\b/, /\bnobody (likes|wants) you\b/, /\byou'?re (worthless|pathetic|disgusting|a waste)\b/, /\bgo die\b/, /\byou should die\b/, /\bfat (pig|cow|loser)\b/, /\bugly (cow|loser|freak)\b/];
const THREAT = [/\bi('?ll| will| am going to|'?m gonna|'?m going to) (kill|hurt|stab|batter|beat|smash) you\b/, /\b(kill|stab|shoot) you\b/, /\byou'?re dead\b/, /\bwatch your back\b/, /\bi know where you live\b/];
const SEXUAL = [/\bnudes?\b/, /\bsend (me )?(pics|pictures|photos)\b/, /\bsex(y|ting)?\b/, /\bporn\b/, /\bdick pic\b/, /\bhorny\b/, /\bboobs?\b/, /\bnaked\b/];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[013457@$!]/g, (c) => LEET[c] ?? c)
    .replace(/[*_.\-]+(?=\w)/g, "")
    .replace(/(\w)\1{2,}/g, "$1$1")
    .replace(/\s+/g, " ")
    .trim();
}

function hasWord(norm: string, words: string[]): boolean {
  const tokens = new Set(norm.split(/[^a-z']+/).filter(Boolean));
  return words.some((w) => tokens.has(w)) || words.some((w) => w.length >= 5 && norm.replace(/[^a-z]/g, "").includes(w));
}

/** Phone numbers, emails, social handles and links. */
export function containsContactDetails(text: string): boolean {
  const t = text.toLowerCase();
  const digits = t.replace(/[\s().\-]/g, "");
  if (/(\+?\d){9,}/.test(digits)) return true;
  if (/[a-z0-9._%+-]+\s*(@|\(at\)| at )\s*[a-z0-9-]+\s*(\.|dot)\s*[a-z]{2,}/.test(t)) return true;
  if (/(^|[\s(])@[a-z0-9_.]{2,}/.test(t)) return true;
  if (/(https?:\/\/|www\.)/.test(t)) return true;
  if (/\b[a-z0-9-]{2,}\.(com|co\.uk|uk|net|org|io|me|app|gg|tv|ly|link|xyz)\b/.test(t)) return true;
  if (/\b(snap|snapchat|insta|instagram|ig|tiktok|discord|whatsapp|telegram)\s*[:\-]?\s*(me|is|at|@)?\s*[a-z0-9_.]{3,}/.test(t) && /\b(add|my|follow|dm|message)\b/.test(t)) return true;
  return false;
}

export function maskMild(text: string): { text: string; masked: boolean } {
  let masked = false;
  const out = text.replace(/[A-Za-z]+/g, (word) => {
    if (MILD.includes(word.toLowerCase())) {
      masked = true;
      return word[0] + "*".repeat(word.length - 1);
    }
    return word;
  });
  return { text: out, masked };
}

export function moderateLocal(text: string, opts: { age: number }): ModerationResult {
  const norm = normalise(text);
  const plain = text.toLowerCase();
  if (SELF_HARM.some((r) => r.test(norm) || r.test(plain))) return { action: "block", reason: "self_harm", supportive: true };
  if (hasWord(norm, SLURS)) return { action: "block", reason: "hate", supportive: false };
  if (BULLYING.some((r) => r.test(norm) || r.test(plain))) return { action: "block", reason: "bullying", supportive: false };
  if (THREAT.some((r) => r.test(norm) || r.test(plain))) return { action: "block", reason: "threat", supportive: false };
  if (SEXUAL.some((r) => r.test(norm) || r.test(plain))) return { action: "block", reason: "sexual", supportive: false };
  if (opts.age < 18 && containsContactDetails(text)) return { action: "block", reason: "contact", supportive: false };
  const m = maskMild(text);
  return { action: "allow", text: m.text, masked: m.masked };
}

export function noteFor(reason: ModerationReason): string {
  if (reason === "self_harm") return SUPPORT_NOTE;
  if (reason === "contact") return CONTACT_NOTE;
  if (reason === "rate_limit") return RATE_NOTE;
  if (reason === "locked") return "Messaging is for members aged 16 and over.";
  return BLOCKED_NOTE;
}

/** Messaging needs 16+, and 16 to 17 year olds must have turned social on. */
export function messagingAllowed(age: number | null, socialEnabled: boolean, messagingEnabled: boolean): { ok: boolean; reason: string } {
  if (age === null) return { ok: false, reason: "Add your date of birth in Profile to use messaging." };
  if (age < 16) return { ok: false, reason: "Messaging is for members aged 16 and over. It keeps younger members safe, and unlocks on your 16th birthday." };
  if (age < 18 && !socialEnabled) return { ok: false, reason: "Turn on social in Profile to message friends." };
  if (!messagingEnabled) return { ok: false, reason: "Messaging is off. Turn it on in Profile, Settings." };
  return { ok: true, reason: "" };
}

export const QUICK_REPLIES = {
  nudge: "Nudge: you haven't logged today. Quick check-in?",
  cheer: "Cheer: big effort today. Keep it going.",
  train: (time: string) => `Train together? I'm going at ${time}.`,
} as const;
