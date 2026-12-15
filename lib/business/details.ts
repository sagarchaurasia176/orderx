export const categories = ["Bakery", "Clothing", "Food & beverages", "Beauty", "Home & living", "Jewellery", "Art & crafts", "Other"];
export const currencies = ["INR", "USD", "GBP", "EUR", "AED", "AUD", "CAD", "SGD", "NZD", "ZAR", "JPY", "BDT", "PKR", "NPR", "LKR"];

export type Details = {
  name: string;
  category: string;
  phone: string;
  currency: string;
  timeZone: string;
};

export function parseDetails(input: unknown, zones: string[]): Details | string {
  if (!input || typeof input !== "object" || Array.isArray(input)) return "Expected business details.";
  const fields = input as Record<string, unknown>;
  const allowed = ["name", "category", "phone", "currency", "timeZone"];
  if (Object.keys(fields).some(k => !allowed.includes(k) || typeof fields[k] !== "string")) {
    return "Unexpected field in business details.";
  }
  const read = (key: string) => String(fields[key] ?? "").trim();
  const name = read("name");
  const category = read("category");
  const phone = read("phone");
  const currency = read("currency");
  const timeZone = read("timeZone");
  if (!name || name.length > 100 || /[\r\n\t]/.test(name)) return "Enter a business name of up to 100 characters.";
  if (!categories.includes(category)) return "Choose a business category.";
  if (phone && (phone.length > 24 || !/^\+?[0-9 ()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
    return "Enter a phone number with 7 to 15 digits, or leave it blank.";
  }
  if (!currencies.includes(currency)) return "Choose a supported currency.";
  if (!zones.includes(timeZone)) return "Choose a valid time zone.";
  return { name, category, phone, currency, timeZone };
}
