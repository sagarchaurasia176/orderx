import { z } from "zod";

const fragment = (max: number) => z.string().trim().max(max);

export const requestSchema = z.strictObject({
  message: z.string().trim().min(1).max(3000),
  requestId: z.uuid(),
});

// Only literal excerpts are permitted. There are no prices, actions, IDs or payment flags.
export const extractionSchema = z.strictObject({
  name: fragment(100), phone: fragment(24), method: fragment(45),
  address: fragment(500), date: fragment(60), time: fragment(60), notes: fragment(500),
  payment: fragment(80),
  items: z.array(z.strictObject({
    product: fragment(100).min(1), variant: fragment(60), quantity: fragment(24),
  })).max(25),
});

export type Extraction = z.infer<typeof extractionSchema>;
export type Extractor = (message: string) => Promise<unknown>;
