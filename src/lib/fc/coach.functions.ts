import { createServerFn } from "@tanstack/react-start";
import type { CoachContextPayload } from "@/lib/ai/coach.server";

export const generateBriefingServer = createServerFn({ method: "POST" })
  .inputValidator((input: { context: CoachContextPayload }) => input)
  .handler(async ({ data }): Promise<{ bullets: string[] | null }> => {
    try {
      const { generateDailyBriefing } = await import("@/lib/ai/coach.server");
      const bullets = await generateDailyBriefing(data.context);
      return { bullets };
    } catch {
      return { bullets: null };
    }
  });