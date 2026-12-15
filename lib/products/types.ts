export type Variant = {
  id: string;
  label: string;
  pricePaise: number;
  available: boolean;
};

export type ProductDetails = {
  name: string;
  category: string;
  description: string;
  variants: Variant[];
};

export type Product = ProductDetails & {
  id: string;
  version: number;
  archived: boolean;
};

// Parse the decimal input as digits to avoid floating point rounding.
export function toPaise(input: string) {
  const value = input.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [units, fraction = ""] = value.split(".");
  const amount = Number(units + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}
