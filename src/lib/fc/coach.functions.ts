import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateCoachBriefing } from "@/lib/ai/coach.server";
import { GatewayError } from "@lovable.dev/ai-gateway";

export const getCoachBriefing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<string[]> => {
    try {
      return await generateCoachBriefing(context.supabase, context.userId);
    } catch (error) {
      if (error instanceof GatewayError) console.error("Coach briefing error", error.code, error.ids);
      return [];
    }
  });
