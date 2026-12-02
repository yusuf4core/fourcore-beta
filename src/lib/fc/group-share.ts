import { z } from "zod";
export const publicBadgeSchema = z.object({
  id: z.string(),
  firstName: z
    .string()
    .max(80)
    .transform((v) => v.trim().split(/\s+/)[0] ?? "Member"),
  groupName: z.string().max(40),
  start: z.string(),
  end: z.string(),
  xp: z.number().int().nonnegative(),
  inviteCode: z.string().max(30),
  hasImage: z.boolean(),
});
export type PublicBadge = z.infer<typeof publicBadgeSchema>;
/** Explicit allowlist: no account ID, contact details, surname or private logs. */
export function sanitizePublicBadge(value: unknown): PublicBadge {
  return publicBadgeSchema.parse(value);
}
export const badgeShareUrl = (id: string) => `https://demo.4corefuel.com/b/${id}`;
export const badgeImageUrl = (id: string) =>
  `https://demo.4corefuel.com/api/public/badge-image/${id}`;
export const badgeDates = (start: string, end: string) =>
  `${new Date(start).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric" })} to ${new Date(end).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric" })}`;
export const ordinal = (n: number) =>
  `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
