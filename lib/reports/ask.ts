import "server-only";
import { createHmac } from "node:crypto";
import { z } from "zod";
import type { Owner } from "@/lib/auth";
import type { Details } from "@/lib/business/details";
import { edenConfigured, structuredRequest } from "@/lib/ai/provider";
import { remaining, usageDay, withSlot } from "@/lib/ai/usage";
import { OrderError } from "@/lib/orders/errors";
import { answerFor } from "./answer";
import { blocked, instruction, intentSchema, localIntent, verifiedIntent } from "./intent";
import type { Reply } from "./types";

const schema = z.strictObject({ question: z.string().trim().min(1).max(300), requestId: z.uuid(), ai: z.boolean() });

export async function ask(owner: Owner, business: Details, input: unknown): Promise<Reply> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new OrderError("Enter a question of up to 300 characters.");
  const { question, requestId, ai } = parsed.data;
  const { day,id } = usageDay(owner.id,business.timeZone);
  const quota = () => remaining(id).catch(() => null);
  if (blocked(question)) return {
    source: "Read only", remaining: await quota(),
    answer: { title: "I can only read reports", text: "I can’t change orders, payments or customers. No changes were made." },
  };

  let plan = localIntent(question);
  let source = "Local report";
  if (ai && edenConfigured() && plan.tool !== "new_order") {
    const hash = createHmac("sha256",process.env.NEXTAUTH_SECRET!)
      .update(JSON.stringify([owner.id,"report-v1",question])).digest("hex");
    try {
      // Store only the report and period for replay. No customer data goes back to the model.
      const result = await withSlot(id,requestId,hash,async () => {
        const response = await structuredRequest("report_query",intentSchema,instruction,{ question });
        return verifiedIntent(question,response);
      });
      plan = { ...intentSchema.parse(result), customer: plan.customer };
      source = "Eden AI · OrderX records";
    } catch (error) {
      if (error instanceof OrderError && error.status !== 429) throw error;
      source = error instanceof OrderError ? "AI limit reached · Local report" : "AI unavailable · Local report";
    }
  }
  const answer = await answerFor(owner,business,day,plan,question);
  return { answer, remaining: await quota(), source };
}
