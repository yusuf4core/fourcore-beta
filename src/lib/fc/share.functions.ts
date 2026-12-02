import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sanitizeShareStats, type ShareStats } from "./share";

export type PublicShare = { id: string; firstName: string; title: string; kind: string; stats: ShareStats; hasImage: boolean; inviteCode: string | null; createdAt: string };

/** Public, no sign-in: reads one share through a narrow security definer function. */
export const getPublicShare = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^[A-Za-z0-9]{8,16}$/) }).parse(d))
  .handler(async ({ data }): Promise<PublicShare | null> => {
    const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return null;
    const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } } });
    const { data: rows } = await client.rpc("get_public_share", { _id: data.id });
    const row = rows?.[0];
    if (!row) return null;
    return { id: row.id, firstName: row.first_name, title: row.title, kind: row.kind, stats: sanitizeShareStats(row.stats), hasImage: Boolean(row.image_path), inviteCode: row.invite_code, createdAt: row.created_at };
  });
