import { createFileRoute } from "@tanstack/react-router";
import { authenticateCoachRequest, buildCoachContextForUser, consumeCoachAllowance, estimateMealFromPhoto } from "@/lib/ai/coach.server";
import { GatewayError } from "@lovable.dev/ai-gateway";

export const Route = createFileRoute("/api/coach-meal-photo")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateCoachRequest(request);
        if (auth instanceof Response) return auth;
        let body: { imageDataUrl?: string };
        try {
          body = await request.json() as { imageDataUrl?: string };
        } catch {
          return Response.json({ error: "Could not read that photo." }, { status: 400 });
        }
        if (!body.imageDataUrl) return Response.json({ error: "Choose a meal photo." }, { status: 400 });
        try {
          const [usage, context] = await Promise.all([consumeCoachAllowance(auth.supabase), buildCoachContextForUser(auth.supabase, auth.userId)]);
          if (!usage.allowed) return Response.json({ error: `You've used all ${usage.limit} Coach messages for today. Your allowance resets at midnight UK time.` }, { status: 429 });
          const estimate = await estimateMealFromPhoto(body.imageDataUrl, context);
          return Response.json(estimate, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          if (error instanceof GatewayError) console.error("Meal photo gateway error", error.code, error.ids);
          const message = error instanceof Error && !("code" in error) ? error.message : "Coach could not estimate that meal. Try a clearer photo.";
          return Response.json({ error: message }, { status: 502 });
        }
      },
    },
  },
});
