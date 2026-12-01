import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createLovableAiGatewayRunIdFetch } from "./run-id.ts";

export {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  getLovableAiGatewayResponseHeaders,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.ts";

export const GATEWAY_BASE_URL = "https://ai.gateway.lovable.dev/v1";
export const COACH_MODEL = "google/gemini-3-flash-preview";

export function createLovableAiGatewayProvider(
  lovableApiKey: string,
  initialRunId: string | undefined,
  options: { baseURL?: string; structuredOutputs?: boolean } = {},
) {
  const runIdFetch = createLovableAiGatewayRunIdFetch(initialRunId);
  const base = (options.baseURL ?? GATEWAY_BASE_URL).replace(/\/+$/, "").replace(/\/v1$/, "");

  const provider = createOpenAICompatible({
    name: "lovable",
    baseURL: `${base}/v1`,
    supportsStructuredOutputs: options.structuredOutputs ?? false,
    headers: {
      "Lovable-API-Key": lovableApiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
    fetch: runIdFetch.fetch,
  });

  return Object.assign(provider, {
    getRunId: runIdFetch.getRunId,
    waitForRunId: runIdFetch.waitForRunId,
  });
}