import { expect, test } from "@playwright/test";
import { evidence, restore } from "../lib/ai/evidence";
import { localExtract } from "../lib/ai/local";
import { prepare } from "../lib/ai/prepare";
import type { Product } from "../lib/products/types";

function product(name: string, label: string, available = true): Product {
  return { name, id: name, description: "", category: "Sample", version: 0, archived: false,
    variants: [{ label, id: name + ":" + label, pricePaise: 1000, available }] };
}

const products = [product("Chocolate Cake", "1 kg"), product("Vanilla Cake","500 g"),
  product("Muffin","Default"), product("Tee","Size M"), product("Brownie","Default",false)];

function draft(message: string, product: string, quantity = "", variant = "", catalogue = products) {
  const response = { name: "", phone: "", method: "", date: "", time: "", notes: "", payment: "", address: "",
    items: [{ product, variant, quantity }] };
  const data = restore(message, evidence(message, response));
  return prepare(data, catalogue, "2026-12-16", "INR", message).lines[0];
}

// These fixtures exercise grounding and matching after the model response.
// Normalized quantities, spacing and units must resolve to actual source text.
const examples = [
  ["Two 1 kg chocolate cakes please", "chocolate cake", 2, "Chocolate Cake:1 kg"],
  ["Tomorrow send 3 vanilla cakes 500gm", "vanilla cake", 3, "Vanilla Cake:500 g"],
  ["ek vanilla 500gm kal chahiye", "vanilla", 1, "Vanilla Cake:500 g"],
  ["bhaiya 2 chocolate cake 1kg wale", "chocolate cake", 2, "Chocolate Cake:1 kg"],
  ["मुझे दो १ किलो चॉकलेट केक चाहिए", "चॉकलेट केक", 2, "Chocolate Cake:1 kg"],
  ["एक 500 ग्राम वनीला केक", "वनीला केक", 1, "Vanilla Cake:500 g"],
  ["Three 1000 g choco cakes", "choco cakes", 3, "Chocolate Cake:1 kg"],
  ["1 vanilla cake 0.5kg pls", "vanilla cake", 1, "Vanilla Cake:500 g"],
  ["I need 4 muffins by noon", "muffins", 4, "Muffin:Default"],
  ["kal teen muffin dena", "muffin", 3, "Muffin:Default"],
  ["दो muffin देना", "muffin", 2, "Muffin:Default"],
  ["6x muffins", "muffins", 6, "Muffin:Default"],
  ["six muffins today", "muffins", 6, "Muffin:Default"],
  ["2 tees size M", "tee", 2, "Tee:Size M"],
  ["1 M tee", "tee", 1, "Tee:Size M"],
  ["कल २ टी नहीं, २ muffin", "muffin", 2, "Muffin:Default"],
  ["Kal 2 chocolate cake chahiye", "chocolate cake", 2, ""],
  ["Send 4 strawberry cakes", "strawberry cakes", 4, ""],
  ["two brownies", "brownies", 2, ""],
  ["Can I have a 2 kg chocolate cake?", "chocolate cake", 1, ""],
  ["1 kg chocolate cake", "chocolate cake", "", "Chocolate Cake:1 kg"],
  ["vanilla cake 500g for tomorrow", "vanilla cake", "", "Vanilla Cake:500 g"],
  ["two tee XL", "tee", 2, ""],
  ["a chocolte cake 1 kg", "chocolte cake", 1, ""],
] as const;

test("catalogue matching and quantity grounding across 24 messages", () => {
  for (const [message, item, quantity, variant] of examples) {
    const line = draft(message, item, String(quantity));
    expect.soft(line, message).toMatchObject({ quantity, variant });
    if (!variant) expect.soft(line.issue, message).toBeTruthy();
  }
});

test("do not guess a flavour, count or weight", () => {
  expect(draft("two vanilla 500g", "vanilla", "2", "", [...products, product("Vanilla Tart","500 g")]).variant).toBe("");
  expect(draft("one chocolte cake 1kg","chocolte cake").issue).toContain("Chocolate Cake");
  expect(draft("1 kg chocolate cake","chocolate cake","1").quantity).toBe("");
  expect(draft("Muffin ₹90", "Muffin", "90").quantity).toBe("");
  expect(draft("5 pm pickup for muffins","muffins","12").quantity).toBe("");
  expect(draft("5 pm pickup for muffins","muffins","5").quantity).toBe("");
  expect(draft("muffins x 4","muffins","4").quantity).toBe(4);
  expect(() => draft("hello there","chocolate cake")).toThrow();
});

test("translated Hindi names and normalized counts are anchored to actual message text", () => {
  const message = "कल शाम 5 बजे पिकअप के लिए दो 1 किलो चॉकलेट केक और एक 500 ग्राम वनीला केक चाहिए।";
  const raw = { name: "", phone: "", method: "pickup", address: "", date: "tomorrow", time: "5 pm", notes: "", payment: "",
    items: [{ product: "chocolate cake", quantity: "2", variant: "1kg" }, { product: "vanilla cake", quantity: "1", variant: "500g" }] };
  const data = restore(message, evidence(message, raw));
  const result = prepare(data, products, "2026-12-16", "INR", message);
  expect(result.lines.map(line => [line.variant, line.quantity])).toEqual([["Chocolate Cake:1 kg",2],["Vanilla Cake:500 g",1]]);
  expect(result).toMatchObject({ dueDate: "2026-12-17", dueTime: "17:00", method: "Pickup" });
});

test("a second cake cannot borrow the first cake's quantity or size", () => {
  const message = "2 chocolate cake 1kg aur vanilla cake";
  const raw = { name: "", phone: "", method: "", address: "", date: "", time: "", notes: "", payment: "",
    items: [{ product: "chocolate cake", quantity: "2", variant: "1kg" }, { product: "vanilla cake", quantity: "2", variant: "1kg" }] };
  expect(restore(message, evidence(message, raw)).items[1]).toEqual({ product: "vanilla cake", quantity: "", variant: "" });
});

test("local fallback keeps the sized shorthand in a mixed order", () => {
  const message = "Bhaiya 2 chocolate cake 1kg wale aur ek vanilla 500gm kal chahiye.";
  const data = localExtract(message, products);
  const result = prepare(data, products, "2026-12-16", "INR", message);
  expect(result.lines.map(line => [line.variant, line.quantity])).toEqual([["Chocolate Cake:1 kg",2],["Vanilla Cake:500 g",1]]);
});
