import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/badge-image/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[A-Za-z0-9]{8,16}$/.test(params.id))
          return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: publicBadge } = await supabaseAdmin.rpc("get_public_group_badge", {
          _id: params.id,
        });
        if (!publicBadge) return new Response("Not found", { status: 404 });
        const { data: share } = await supabaseAdmin
          .from("group_badge_shares")
          .select("image_path")
          .eq("id", params.id)
          .single();
        if (!share) return new Response("Not found", { status: 404 });
        const { data: file } = await supabaseAdmin.storage
          .from("share-cards")
          .download(share.image_path);
        if (!file) return new Response("Not found", { status: 404 });
        return new Response(await file.arrayBuffer(), {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
