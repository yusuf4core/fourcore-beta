import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sanitizePublicBadge } from "./group-share";
import type { Database } from "@/integrations/supabase/types";
export const getPublicBadge = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^[A-Za-z0-9]{8,16}$/) }).parse(d))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"],
      key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return null;
    const db = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data: row, error } = await db.rpc("get_public_group_badge", { _id: data.id });
    if (error || !row) return null;
    return sanitizePublicBadge(row);
  });
export const createBadgeShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().regex(/^[A-Za-z0-9]{8,16}$/),
        awardId: z.string().uuid(),
        imagePath: z.string().max(150),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    if (data.imagePath !== `${context.userId}/${data.id}.png`)
      throw new Error("Invalid card image");
    const { data: award } = await context.supabase
      .from("group_leader_windows")
      .select("id")
      .eq("id", data.awardId)
      .eq("winner_id", context.userId)
      .single();
    if (!award) throw new Error("This badge is not available.");
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("date_of_birth,social_enabled")
      .eq("id", context.userId)
      .single();
    if (!profile?.date_of_birth || !profile.social_enabled)
      throw new Error("Turn on social to share this badge.");
    const { data: allowed } = await context.supabase.rpc("can_share_publicly", {
      _user_id: context.userId,
    });
    if (!allowed) throw new Error("Public links are for members aged 16 and over.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const file = await supabaseAdmin.storage.from("share-cards").download(data.imagePath);
    if (file.error || !file.data) throw new Error("Save the card image first.");
    const { error } = await supabaseAdmin
      .from("group_badge_shares")
      .insert({
        id: data.id,
        award_id: data.awardId,
        user_id: context.userId,
        image_path: data.imagePath,
      });
    if (error) throw new Error("Could not create the badge link.");
    return { id: data.id };
  });
