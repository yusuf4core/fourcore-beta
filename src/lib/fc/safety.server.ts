import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { ModerationReason } from "./moderation";

type AiVerdict = { category: "none" | "hate" | "sexual" | "threat" | "self_harm" | "bullying" };

/** Second opinion from Lovable AI. Delivery stops if the safety check is unavailable. */
export async function aiModerate(text: string, age: number): Promise<ModerationReason | null> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "You moderate short chat messages between friends in a UK fitness app. Users are 16 or over; the sender is " + age +
        ". Classify the message. Friendly banter, mild swearing, training talk and food talk are 'none'. Use 'hate' for slurs or attacks on protected traits, 'sexual' for sexual content or requests, 'threat' for threats of violence, 'self_harm' for the sender expressing self-harm or suicidal thoughts, 'bullying' for insults meant to demean or exclude. Return only the structured result.",
      input: [{ role: "user", content: [{ type: "input_text", text: text.slice(0, 1000) }] }],
      text: { format: { type: "json_schema", name: "moderation", strict: true, schema: {
        type: "object", additionalProperties: false,
        properties: { category: { type: "string", enum: ["none", "hate", "sexual", "threat", "self_harm", "bullying"] } },
        required: ["category"],
      } } },
      max_output_tokens: 200,
    });
    let out = "";
    for await (const event of stream) if (event.type === "response.output_text.delta") out += event.delta;
    const verdict = JSON.parse(out) as AiVerdict;
    if (!["none", "hate", "sexual", "threat", "self_harm", "bullying"].includes(verdict.category)) throw new Error("Invalid safety verdict");
    return verdict.category === "none" ? null : verdict.category;
  } catch (error) {
    if (error instanceof GatewayError) console.error("Moderation gateway error", error.code, error.ids);
    else console.error("Moderation failed", error instanceof Error ? error.message : "unknown");
    throw new Error("The safety check is unavailable. Your message wasn't sent. Try again shortly.");
  }
}

export function ageFromDob(dob: string | null): number | null {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age -= 1;
  return age;
}

/** In-app alert for every admin. */
export async function notifyAdmins(title: string, body: string, route: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: admins } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
  if (!admins?.length) return;
  await supabaseAdmin.from("notifications").insert(admins.map((a) => ({ id: crypto.randomUUID(), user_id: a.user_id, type: "admin-alert", title, body, data: { route, server: true } })));
}
