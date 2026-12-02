import { createFileRoute } from "@tanstack/react-router";

// Public: serves only the card image a member chose to share. No private data.
export const Route = createFileRoute("/api/public/share-image/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params.id.replace(/\.png$/, "");
        if (!/^[A-Za-z0-9]{8,16}$/.test(id)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin.from("workout_shares").select("image_path").eq("id", id).maybeSingle();
        if (!row?.image_path) return new Response("Not found", { status: 404 });
        const { data: file } = await supabaseAdmin.storage.from("share-cards").download(row.image_path);
        if (!file) return new Response("Not found", { status: 404 });
        return new Response(await file.arrayBuffer(), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
