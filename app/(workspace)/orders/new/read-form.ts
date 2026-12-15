import type { Draft } from "@/lib/orders/types";
import type { Option } from "./item-fields";

export function readForm(form: HTMLFormElement, options: Option[]): Draft {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? "").trim();
  const id = text("customerId");
  const quantities = data.getAll("quantity");
  return {
    customer: id ? { id } : { name: text("name"), phone: text("phone") },
    items: data.getAll("variant").map((value, index) => ({
      productId: options.find(v => v.variantId === value)?.productId ?? "",
      variantId: String(value), quantity: Number(quantities[index]),
    })),
    fulfillment: text("fulfillment") === "Delivery" ? "Delivery" : "Pickup",
    address: text("address"), dueDate: text("dueDate"), dueTime: text("dueTime"), notes: text("notes"),
  };
}
