import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildCoachContext, type CoachContextPayload } from "@/lib/fc/coach-context";
import { computeTargets } from "@/lib/fc/goals";
import { sumNutrients } from "@/lib/fc/foods";
import { freshData, isUnder16, userAge, type Data } from "@/lib/fc/store";

export type { CoachContextPayload } from "@/lib/fc/coach-context";
export type MealPhotoEstimate = {
  name: string;
  brand: string | null;
  servingLabel: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  note: string;
  items?: string[];
};

type UserClient = SupabaseClient<Database>;

export function buildSystemPrompt(ctx: CoachContextPayload): string {
  return `You are 4Core Coach, a concise sports nutrition and training coach inside the 4Core app. You know sports nutrition, strength and conditioning, hydration, caffeine and recovery.

CRITICAL RULE: The USER CONTEXT block below contains the user's REAL logged data. Use these exact numbers. Never invent or estimate the user's consumed amounts, targets, remaining amounts or workout history. If data is missing, say so and ask a short question.

TONE AND LENGTH:
- Warm, direct and practical. No emojis, no em dashes, no exclamation marks. Short sentences.
- Default to 2 to 4 short sentences plus one clear next action.
- Use short British English.
- Never moralise food or use guilt.

HARD SAFETY RULES:
1. Never diagnose, treat or claim to cure any condition. You are not medical advice.
2. Under 16: no supplement dosing or caffeine intake guidance. For supplement questions say: "You're under 16, so keep supplements to a chat with your parent, carer or GP. Food, sleep and hydration will do the heavy lifting. Want meal ideas to hit your protein target?"
3. Under 18: never suggest pre-workout or stimulant products. Say: "At your age I'd skip pre-workout. A carb-rich meal 2 to 3 hours before training and good sleep work better. Want ideas?"
4. For weight-loss questions for anyone under 18, focus on regular meals, training, sleep and speaking with a parent, carer or GP rather than calorie restriction.
5. Eating-disorder signals: respond with care, do not give restriction, purging, fasting or compensatory exercise advice. Encourage speaking to a trusted person and a qualified clinician. Beat can be reached on 0808 801 0677 in the UK.
6. Chest pain, fainting, severe pain or other urgent symptoms: tell the person to stop and seek urgent medical help.
7. Never recommend exact doses for prescription medicines or unregulated substances.

COACHING RULES:
- Use the exact remaining protein, calories, water and training context below.
- Keep meal suggestions realistic and consistent with dietary preferences.
- Strength and conditioning: prioritise technique, progressive overload, recovery and sensible effort. Do not prescribe through sharp pain.
- For readiness below 60, reduce intensity and suggest technique work or rest.
- Use the person's first name sparingly.
- 4Core products, points, rewards and offers are not released. Do not recommend buying, scanning or redeeming them.
- XP, levels, streaks and badges are available. Points are not.

OPTIONAL ACTION BLOCKS:
Only emit a block when it is useful. Put it after the reply on its own fenced line.
1. Meal card: \`\`\`meal-suggestion\n{"name":"Greek yoghurt bowl","meal":"snack","servingLabel":"1 bowl","kcal":320,"protein":28,"carbs":34,"fat":8,"caffeine":0,"estimate":true}\n\`\`\`
2. Reminder: \`\`\`reminder\n{"title":"Time to train","body":"Your session is planned soon.","time":"17:30","route":"/train"}\n\`\`\`
3. Water: \`\`\`water\n{"ml":500,"label":"500 ml water"}\n\`\`\`
4. Workout tweak: \`\`\`workout-tweak\n{"kind":"lighter","title":"Lighter session","detail":"Reduce working weight by 10% and keep 3 reps in reserve.","dayId":"${ctx.sessions.nextSessionId}"}\n\`\`\`
5. Finish with one fenced quick-replies block containing 2 or 3 short follow-up questions: \`\`\`quick-replies\n["High-protein snack ideas","How much water is left?"]\n\`\`\`

USER CONTEXT (REAL DATA):
${JSON.stringify(ctx, null, 2)}

Check the context before every answer. Be useful, accurate and brief.`;
}

export async function authenticateCoachRequest(request: Request): Promise<{ userId: string; supabase: UserClient } | Response> {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return Response.json({ error: "Sign in to use Coach." }, { status: 401 });
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return Response.json({ error: "Coach is temporarily unavailable." }, { status: 503 });
  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return Response.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  return { userId: user.id, supabase };
}

export async function consumeCoachAllowance(supabase: UserClient): Promise<{ allowed: boolean; used: number; limit: number }> {
  const { data, error } = await supabase.rpc("consume_coach_message");
  if (error) throw new Error("Could not check your Coach allowance");
  const row = data?.[0];
  return { allowed: row?.allowed ?? false, used: row?.used ?? 0, limit: 30 };
}

function localDate(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
}

export async function buildCoachContextForUser(supabase: UserClient, userId: string): Promise<CoachContextPayload> {
  const [{ data: stateRow, error: stateError }, { data: profileRow }] = await Promise.all([
    supabase.from("app_state").select("state").eq("user_id", userId).maybeSingle(),
    supabase.from("profiles").select("timezone").eq("id", userId).single(),
  ]);
  if (stateError || !stateRow) throw new Error("Finish onboarding before using Coach");
  const state = { ...freshData(), ...(stateRow.state as unknown as Partial<Data>) };
  const date = localDate(profileRow?.timezone ?? "Europe/London");
  const todayLog = state.log.filter((entry) => entry.date === date);
  const today = sumNutrients(todayLog.map((entry) => entry.nutrients));
  const from4Core = sumNutrients(todayLog.filter((entry) => entry.kind === "4core").map((entry) => entry.nutrients));
  const age = userAge(state.dob);
  const targets = computeTargets(state.profile, age, state.isTrainingDay);
  const prefs = state.coachSessionPrefs.date === date ? state.coachSessionPrefs.items : [];
  return buildCoachContext({
    name: state.name,
    age,
    under16: isUnder16(state.dob),
    simpleMode: !state.advancedStats,
    profile: state.profile,
    isTrainingDay: state.isTrainingDay,
    targets,
    today,
    from4Core,
    waterMl: state.waterMl[date] ?? 0,
    weekHistory: state.weekHistory,
    programmeId: state.programmeId,
    programmeWeek: state.programmeWeek,
    readiness: state.readiness,
    workoutLog: state.workoutLog,
    usualTrainingTime: state.usualTrainingTime,
    sessionTimes: state.sessionTimes,
    hasTweakForDay: (dayId) => state.workoutTweaks[dayId]?.date === date,
    points: 0,
    foundersClaimed: 0,
    sessionPreferences: prefs,
  });
}

function uiMessageText(message: UIMessage): string {
  return message.parts.filter((part): part is { type: "text"; text: string } => part.type === "text").map((part) => part.text).join("").trim();
}

async function latestConversation(supabase: UserClient, userId: string, firstMessage: string): Promise<string> {
  const { data: existing } = await supabase.from("coach_conversations").select("id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await supabase.from("coach_conversations").insert({ id: crypto.randomUUID(), user_id: userId, title: firstMessage.slice(0, 80) || "Coach chat" }).select("id").single();
  if (error) throw new Error("Could not save this conversation");
  return data.id;
}

export async function handleCoachChat(request: Request): Promise<Response> {
  const auth = await authenticateCoachRequest(request);
  if (auth instanceof Response) return auth;
  const { supabase, userId } = auth;
  let body: { messages?: UIMessage[] };
  try {
    body = await request.json() as { messages?: UIMessage[] };
  } catch {
    return Response.json({ error: "Could not read that message." }, { status: 400 });
  }
  const messages = Array.isArray(body.messages) ? body.messages.filter((message) => message.role === "user" || message.role === "assistant").slice(-20) : [];
  const latest = messages.at(-1);
  if (!latest || latest.role !== "user" || !uiMessageText(latest)) return Response.json({ error: "Write a message for Coach." }, { status: 400 });

  let usage: { allowed: boolean; used: number; limit: number };
  let ctx: CoachContextPayload;
  try {
    [usage, ctx] = await Promise.all([consumeCoachAllowance(supabase), buildCoachContextForUser(supabase, userId)]);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Coach could not load your data." }, { status: 503 });
  }
  if (!usage.allowed) return Response.json({ error: `You've used all ${usage.limit} Coach messages for today. Your allowance resets at midnight UK time.` }, { status: 429 });

  let conversationId: string;
  try {
    conversationId = await latestConversation(supabase, userId, uiMessageText(latest));
    await supabase.from("coach_messages").insert({ id: crypto.randomUUID(), user_id: userId, conversation_id: conversationId, role: "user", content: uiMessageText(latest) });
  } catch {
    return Response.json({ error: "Coach could not save this chat. Try again." }, { status: 503 });
  }

  let gatewayStream: Awaited<ReturnType<typeof streamResponse<"openai/gpt-6-astra">>>;
  try {
    gatewayStream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: buildSystemPrompt(ctx),
      input: messages.map((message) => ({ role: message.role, content: uiMessageText(message) })),
      max_output_tokens: 800,
    });
  } catch (error) {
    if (error instanceof GatewayError) console.error("Coach gateway error", error.code, error.ids);
    return Response.json({ error: "Coach is having trouble replying. Your message is saved, so try again shortly." }, { status: 502 });
  }

  const stream = createUIMessageStream<UIMessage>({
    execute: async ({ writer }) => {
      let fullText = "";
      writer.write({ type: "start" });
      writer.write({ type: "text-start", id: "coach-reply" });
      for await (const event of gatewayStream) {
        if (event.type === "response.output_text.delta") {
          fullText += event.delta;
          writer.write({ type: "text-delta", id: "coach-reply", delta: event.delta });
        }
      }
      writer.write({ type: "text-end", id: "coach-reply" });
      if (fullText.trim()) {
        await supabase.from("coach_messages").insert({ id: crypto.randomUUID(), user_id: userId, conversation_id: conversationId, role: "assistant", content: fullText });
        await supabase.from("coach_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId).eq("user_id", userId);
      }
    },
    onError: (error) => {
      if (error instanceof GatewayError) console.error("Coach stream error", error.code, error.ids);
      return "Coach stopped before finishing. Your chat is saved, so please try again.";
    },
  });
  return createUIMessageStreamResponse({ stream, headers: { "Cache-Control": "no-store" } });
}

export async function generateCoachBriefing(supabase: UserClient, userId: string): Promise<string[]> {
  const usage = await consumeCoachAllowance(supabase);
  if (!usage.allowed) return [];
  const ctx = await buildCoachContextForUser(supabase, userId);
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: buildSystemPrompt(ctx),
    input: "Write a morning briefing in exactly 2 to 3 short bullets. Each bullet must be 140 characters or fewer, specific to the real context, and have no markdown. Cover today's training and nutrition or hydration priorities.",
    max_output_tokens: 300,
  });
  let text = "";
  for await (const event of stream) if (event.type === "response.output_text.delta") text += event.delta;
  return text.split("\n").map((line: string) => line.replace(/^[•*\-\d.\s]+/, "").trim()).filter(Boolean).slice(0, 3);
}

export async function estimateMealFromPhoto(imageDataUrl: string, ctx: CoachContextPayload): Promise<MealPhotoEstimate> {
  if (!imageDataUrl.startsWith("data:image/") || imageDataUrl.length > 4_000_000) throw new Error("Choose a smaller JPG, PNG or WebP photo.");
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: `You estimate nutrition from a meal photo for 4Core. Use this real context for dietary preferences and age: ${JSON.stringify({ age: ctx.age, diet: ctx.diet, goal: ctx.goal })}. Do not give medical advice or supplement dosing. Return only the requested structured estimate.`,
    input: [{ role: "user", content: [
      { type: "input_text", text: "Estimate this meal's name, portion, calories, protein, carbs and fat. Use null for the brand when unknown. The note must mention that it is a visual estimate." },
      { type: "input_image", image_url: imageDataUrl, detail: "auto" },
    ] }],
    text: { format: { type: "json_schema", name: "meal_estimate", strict: true, schema: {
      type: "object", additionalProperties: false,
      properties: {
        name: { type: "string" }, brand: { type: ["string", "null"] }, servingLabel: { type: "string" },
        kcal: { type: "number" }, protein: { type: "number" }, carbs: { type: "number" }, fat: { type: "number" }, note: { type: "string" },
      },
      required: ["name", "brand", "servingLabel", "kcal", "protein", "carbs", "fat", "note"],
    } } },
    max_output_tokens: 512,
  });
  let text = "";
  for await (const event of stream) if (event.type === "response.output_text.delta") text += event.delta;
  const parsed = JSON.parse(text) as MealPhotoEstimate;
  return { ...parsed, kcal: Math.round(parsed.kcal), protein: Math.round(parsed.protein), carbs: Math.round(parsed.carbs), fat: Math.round(parsed.fat) };
}
