import { createFileRoute } from "@tanstack/react-router";
import { estimateMealFromPhoto, type CoachContextPayload } from "@/lib/ai/coach.server";

export const Route = createFileRoute("/api/coach-meal-photo")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { imageDataUrl?: string; context?: CoachContextPayload };
        try {
          body = (await request.json()) as { imageDataUrl?: string; context?: CoachContextPayload };
        } catch {
          return Response.json({ error: "Invalid request body." }, { status: 400 });
        }
        if (!body.imageDataUrl || typeof body.imageDataUrl !== "string") {
          return Response.json({ error: "No photo provided." }, { status: 400 });
        }
        try {
          const estimate = await estimateMealFromPhoto(body.imageDataUrl, body.context);
          return Response.json(estimate);
        } catch (err) {
          const message = err instanceof Error ? err.message : "Could not estimate meal from photo.";
          return Response.json({ error: message }, { status: 502 });
        }
      },
    },
  },
});