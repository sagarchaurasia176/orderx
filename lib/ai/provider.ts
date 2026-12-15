import "server-only";
import { z } from "zod";
const endpoint = "https://api.edenai.run/v3/chat/completions";
const defaultModel = "olala-v1.0-mini-7a1b";

const completion = z.object({
  choices: z.array(z.object({
    finish_reason: z.literal("stop").nullish(),
    message: z.object({ content: z.string().min(1).max(32000), refusal: z.null().optional() }),
  })).min(1),
});

export function edenConfigured() {
  const key = process.env.EDENAI_API_KEY?.trim();
  return Boolean(key && key !== "<your-api-key>");
}

export async function structuredRequest(name: string, schema: z.ZodType, instruction: string, input: object): Promise<unknown> {
  const responseSchema = z.toJSONSchema(schema, { target: "draft-7" });
  delete responseSchema.$schema;
  if (!edenConfigured()) throw new Error("Eden AI is not configured");
  const response = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(24000),
    headers: {
      Authorization: "Bearer " + process.env.EDENAI_API_KEY!.trim(),
      "Content-Type": "application/json",
      "x-edenai-metadata": "enabled",
    },
    body: JSON.stringify({
      model: process.env.EDENAI_MODEL?.trim() || defaultModel,
      messages: [
        { role: "system", content: instruction },
        { role: "user", content: JSON.stringify(input) },
      ],
      stream: false,
      response_format: { type: "json_schema", json_schema: { name, schema: responseSchema } },
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error("Eden AI request failed"), { status: response.status });
  }
  const result = completion.parse(await response.json());
  const content = result.choices[0].message.content.trim();
  return JSON.parse(content);
}
