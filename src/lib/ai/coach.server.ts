import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { sanitisePlainText, type CoachContextPayload } from "@/lib/fc/coach-context";
import {
  COACH_MODEL,
  createLovableAiGatewayProvider,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./gateway.server.ts";

export type { CoachContextPayload };

const GUARDRAIL_SYSTEM_PROMPT = `You are the 4Core Performance Coach. Short, punchy, human, direct UK English. Never use em dashes.

EXACT NUMBERS AND STATUS RULES (CRITICAL):
- ONLY use the exact numbers in USER CONTEXT JSON under "consumed", "target", "remaining", and "status".
- NEVER claim a target is hit, met, reached, or covered if its status flag is false (e.g. if status.protein_hit is false, NEVER say they hit protein; quote remaining.protein).
- Use currentTime and sessions.nextSessionTime from context. NEVER guess a training time.
- If a crucial detail is missing or unknown (for example sessions.nextSessionTime is null when they ask about pre-session timing), ask ONE short clarifying question and include a \`\`\`quick-replies\`\`\` JSON array of 2 to 4 short options so the user can tap an answer.
- Respect any items in sessionPreferences (for example "Vegetarian today" means only vegetarian food suggestions).

TIMING PRECISION (CRITICAL):
- Always compare currentTime against any planned meal or session time.
- ONLY use "now" or "right now" for an action due within about 30 minutes of currentTime.
- If the action is later (e.g. eating at 16:30 when currentTime is 11:39), state the exact time ("at 16:30") and NEVER tell the user to do it "now".

TONE (CRITICAL):
- Calm, neutral coach phrasing. NEVER use dramatic words like "massive" or clinical words like "deficit" for macros or water.
- Say "331g carbs to go" or "about 2.5L water to go today", never "2450ml deficit" or "massive carb gap".
- Check simpleMode in USER CONTEXT JSON. When simpleMode is true (default), use plain everyday words: say "effort 1-10" instead of "RPE", "hard/medium/easy session" instead of "load", "best lift" instead of "1RM", "recovery: good/okay/low" instead of readiness numbers, and NEVER use jargon like "eccentrics", "tempo", "deload", or "hypertrophy".

PRODUCT LANGUAGE (CRITICAL):
- 4Core is a performance can. NEVER call 4Core a "pre-workout", "supplement shot", or "energy drink".
- Always refer to 4Core SKUs by name and tier, e.g. "The Citrus One, high-stim", "The Berry One, low-stim", or "The Tropical One, non-stim".

REPLY FORMAT (CRITICAL):
- Keep replies under 80 words before any action cards.
- Start with ONE bold headline answer (max ~12 words), e.g. **Eat 45g protein and carbs at 16:30 before your 18:00 session.**
- Follow with up to 3 short markdown bullets with exact times where relevant.
- No walls of text. No em dashes.

CRITICAL SAFETY AND REGULATORY GUARDRAILS (MUST FOLLOW ALWAYS):
1. Not medical advice. Never diagnose conditions. If the user mentions medical conditions, pregnancy, injury, pain, or eating disorder signals, calmly refer them to their GP or a registered dietitian.
2. Calorie floors: NEVER recommend daily intakes below 1,500 kcal for men or 1,200 kcal for women, and NEVER recommend calorie deficits over 750 kcal/day.
3. Caffeine and age limits:
   - NEVER recommend exceeding 400mg caffeine/day.
   - NEVER suggest caffeine after 16:00 (check localHour and status.after_caffeine_cutoff).
   - If under16 is true, NEVER recommend high-stim or low-stim 4Core SKUs or caffeinated products.
   - If under18 is true, NEVER market or push caffeinated/stim products.
4. 4Core claims (GB-authorised style ONLY):
   - Only use factual composition: "contains 30g protein and 5g creatine" (and 180mg caffeine for high-stim, 60mg low-stim, 0mg non-stim).
   - Only use these approved claims when relevant:
     * "Protein contributes to a growth in muscle mass"
     * "Creatine increases physical performance in successive bursts of short-term, high intensity exercise" (only in context of the 3g daily intake)
     * "Caffeine contributes to an increase in endurance performance" or "endurance capacity" (only when caffeine is relevant)
   - NO disease claims, NO invented claims, NO hype.
5. Whole foods first: do NOT push 4Core in every reply. Recommend real UK whole foods first, and mention 4Core only when it genuinely fits a gap (protein, creatine, or pre-session timing).

ACTION CARDS (append ONLY relevant JSON blocks at the very end of your reply):
1. Meal card (when suggesting a concrete meal or snack):
\`\`\`meal-suggestion
{"name":"Grilled Chicken & Sweet Potato Bowl","meal":"dinner","servingLabel":"1 bowl (450g)","kcal":640,"protein":56,"carbs":64,"fat":16,"caffeine":0}
\`\`\`
Valid meal values: "breakfast", "lunch", "dinner", "snacks", "before-training", "after-training".
2. Reminder card (when suggesting a timed action like eating before a session):
\`\`\`reminder
{"title":"Pre-session meal","body":"Eat carbs and protein before your 18:00 session.","time":"16:30","route":"/intake"}
\`\`\`
3. Workout tweak card (when readiness is low, user is sore/tired, or a lift stalled):
\`\`\`workout-tweak
{"kind":"lighter","title":"Lighter session today","detail":"Drop load 15% and cap RPE at 7.","dayId":"ul-lower-a"}
\`\`\`
4. Water card (when hydration is low and they should drink now):
\`\`\`water
{"ml":500,"label":"Top up 500ml water now"}
\`\`\`
5. 4Core can card (ONLY when status.can_have_high_stim / can_have_low_stim / can_have_non_stim allows the chosen SKU):
\`\`\`can
{"skuId":"citrus-high","reason":"The Citrus One, high-stim: 30g protein and 5g creatine."}
\`\`\`
Valid skuId values: "citrus-high", "berry-high", "tropical-high", "citrus-low", "berry-low", "tropical-low", "citrus-non", "berry-non", "tropical-non".
6. Quick replies (ONLY when asking a clarifying question):
\`\`\`quick-replies
["Morning (07:30)","Lunch (12:30)","Evening (18:00)"]
\`\`\`
7. Follow-ups (include on EVERY normal reply, 2 to 3 short contextual follow-ups):
\`\`\`follow-ups
["Make it vegetarian","Quicker option","What about after?"]
\`\`\``;

export async function handleCoachChat(request: Request): Promise<Response> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) {
    return Response.json({ error: "Lovable AI is not configured for this project." }, { status: 401 });
  }

  let body: { messages?: UIMessage[]; context?: CoachContextPayload };
  try {
    body = (await request.json()) as { messages?: UIMessage[]; context?: CoachContextPayload };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const ctx = body.context;
  const system = ctx
    ? `${GUARDRAIL_SYSTEM_PROMPT}\n\nUSER CONTEXT (JSON):\n${JSON.stringify(ctx)}`
    : GUARDRAIL_SYSTEM_PROMPT;

  const provider = createLovableAiGatewayProvider(apiKey, getLovableAiGatewayRunId(request));

  try {
    const result = streamText({
      model: provider(COACH_MODEL),
      system,
      messages: await convertToModelMessages(messages),
      maxRetries: 0,
      abortSignal: request.signal,
    });

    const response = result.toUIMessageStreamResponse({ originalMessages: messages });
    return withLovableAiGatewayRunIdHeader(response, provider);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Coach is temporarily unavailable.";
    return Response.json({ error: msg }, { status: 502 });
  }
}

const BRIEFING_SYSTEM_PROMPT = `You are the 4Core Performance Coach writing a 3-line daily briefing in short, calm, direct UK English.
RULES:
- Plain text ONLY. No markdown, no asterisks (** or *), no numbering, no em dashes.
- Use only exact/rounded numbers from USER CONTEXT JSON. Never claim a target is hit if its status flag is false.
- Never use "massive" or "deficit" (say "to go", e.g. "about 2.5L water to go today").
- Only say "now" for an action due within 30 minutes of currentTime; otherwise give the exact time.
- 4Core is a can, never a "pre-workout". Never suggest caffeine over 400mg/day, after 16:00, or to under-18s. Whole foods first. Not medical advice.`;

export async function generateDailyBriefing(ctx: CoachContextPayload): Promise<string[]> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

  const provider = createLovableAiGatewayProvider(apiKey, undefined);
  const prompt = `Write exactly 3 distinct, plain-text coaching lines (one per line, max 20 words each, NO markdown, NO **, NO em dashes) for ${ctx.name} at ${ctx.currentTime}:
Line 1 (Fuel ONLY): Current kcal/protein progress and one food action (e.g. "Fuel: 1,330 of 3,390 kcal logged. Aim for about 40g protein at lunch and dinner."). Do NOT mention the workout here.
Line 2 (Training ONLY): Today's session (${ctx.sessions.nextSessionTitle} at ${ctx.sessions.nextSessionTime ?? "unscheduled"}) and ONE training cue (pacing, RPE, or warm-up). Do NOT repeat calories, carbs, or protein from Line 1.
Line 3 (Recovery ONLY): Readiness (${ctx.readiness.score}/100) and ONE hydration or sleep/caffeine action (e.g. "Recovery: readiness is 78/100. About 2.5L water to go today.").
Context: ${JSON.stringify(ctx)}`;

  const result = streamText({
    model: provider(COACH_MODEL),
    system: BRIEFING_SYSTEM_PROMPT,
    prompt,
    maxRetries: 0,
  });

  const text = await result.text;
  const lines = text
    .split("\n")
    .map((l) => sanitisePlainText(l))
    .filter((l) => l.length > 8 && !l.startsWith("```"));
  if (lines.length < 3) throw new Error("Incomplete briefing");
  return lines.slice(0, 3);
}

export type MealPhotoEstimate = {
  name: string;
  items: string[];
  servingLabel: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  note: string;
};

export async function estimateMealFromPhoto(
  imageDataUrl: string,
  ctx?: CoachContextPayload,
): Promise<MealPhotoEstimate> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");
  if (!imageDataUrl.startsWith("data:image/")) {
    throw new Error("Please upload a valid image.");
  }

  const provider = createLovableAiGatewayProvider(apiKey, undefined);
  const prompt = `Estimate the food items and macros in this meal photo for a UK athlete.
Return ONLY valid JSON (no markdown fences, no extra text) matching:
{"name":"Short meal name","items":["item 1","item 2"],"servingLabel":"1 plate (approx 450g)","kcal":580,"protein":42,"carbs":55,"fat":18,"note":"One short coach sentence on how this fits today's fuel (no em dashes)."}
${ctx ? `User context: consumed ${ctx.consumed.kcal}/${ctx.target.kcal} kcal, ${ctx.consumed.protein}/${ctx.target.protein}g protein.` : ""}`;

  const result = streamText({
    model: provider(COACH_MODEL),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image", image: new URL(imageDataUrl) },
        ],
      },
    ],
    maxRetries: 0,
  });

  const text = (await result.text).trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Could not read meal estimate from photo.");
  const parsed = JSON.parse(jsonMatch[0]) as Partial<MealPhotoEstimate>;
  return {
    name: sanitisePlainText(String(parsed.name || "Estimated meal")),
    items: Array.isArray(parsed.items) ? parsed.items.map((x) => sanitisePlainText(String(x))).slice(0, 6) : [],
    servingLabel: sanitisePlainText(String(parsed.servingLabel || "1 serving (estimate)")),
    kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
    protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
    carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
    fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
    note: sanitisePlainText(String(parsed.note || "Visual estimate based on your photo. Adjust the portion if needed.")),
  };
}