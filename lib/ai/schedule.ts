import { digits } from "./aliases";

function dateFor(raw: string, today: string) {
  const text = digits(raw).toLowerCase();
  if (/^(today|aaj|आज)$/.test(text)) return today;
  if (/^(tomorrow|tmrw|kal|कल)$/.test(text)) {
    const d = new Date(today + "T00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0,10);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(Date.parse(text)) &&
    new Date(text).toISOString().startsWith(text)) return text;
  return "";
}

function timeFor(raw: string) {
  const text = digits(raw).toLowerCase().replace(/\./g, "");
  const match = /^(?:(सुबह|शाम|रात|subah|shaam|sham|raat)\s*)?(\d{1,2})(?::([0-5]\d))?\s*(am|pm|बजे|baje)?$/.exec(text);
  if (!match) return "";
  let hour = Number(match[2]);
  const pm = /pm|शाम|रात|shaam|sham|raat/.test(text);
  if (pm || /am|सुबह|subah/.test(text)) {
    if (hour < 1 || hour > 12) return "";
    hour = hour % 12 + (pm ? 12 : 0);
  } else if (!match[3] || hour > 23) return "";
  return String(hour).padStart(2,"0") + ":" + (match[3] || "00");
}

export function schedule(date: string, time: string, today: string, warnings: string[]) {
  const dueDate = dateFor(date, today);
  const dueTime = dueDate ? timeFor(time) : "";
  if ((date || time) && !dueDate) warnings.push("Choose an exact date for “" + (date || time) + "”.");
  if (time && !dueTime) warnings.push("Check the time for “" + time + "”.");
  if (/^(kal|कल)$/i.test(date)) warnings.push("We read “" + date + "” as tomorrow. Check the date.");
  return { dueDate, dueTime };
}
