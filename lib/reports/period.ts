export const periods = ["all", "today", "yesterday", "week", "last_week", "month", "last_month", "tomorrow"] as const;
export type Period = typeof periods[number];
export type Interval = "Daily" | "Weekly" | "Monthly";

function shift(day: string, days: number, months = 0) {
  const date = new Date(day + "T00:00Z");
  date.setUTCMonth(date.getUTCMonth() + months);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0,10);
}

// Calendar arithmetic on local date labels avoids adding 24 hours across DST.
export function bounds(day: string, period: Period) {
  const monday = shift(day, -((new Date(day + "T00:00Z").getUTCDay() + 6) % 7));
  const first = day.slice(0,8) + "01";
  const yesterday = shift(day,-1);
  const tomorrow = shift(day,1);
  switch (period) {
    case "today": return { start: day, end: day, label: "Today" };
    case "yesterday": return { start: yesterday, end: yesterday, label: "Yesterday" };
    case "tomorrow": return { start: tomorrow, end: tomorrow, label: "Tomorrow" };
    case "week": return { start: monday, end: shift(monday,6), label: "This week" };
    case "last_week": return { start: shift(monday,-7), end: shift(monday,-1), label: "Last week" };
    case "month": return { start: first, end: shift(first,-1,1), label: "This month" };
    case "last_month": return { start: shift(first,0,-1), end: shift(first,-1), label: "Last month" };
    case "all": return { start: "0001-01-01", end: "9999-12-31", label: "All time" };
  }
}

export function buckets(day: string, interval: Interval) {
  const monthly = interval === "Monthly";
  const weekly = interval === "Weekly";
  const anchor = bounds(day, monthly ? "month" : weekly ? "week" : "today").start;
  const length = monthly ? 6 : 7;
  const offset = (n: number) => monthly ? shift(anchor,0,n) : shift(anchor,weekly ? n * 7 : n);
  return Array.from({ length }, (_, i) => {
    const start = offset(i + 1 - length);
    const end = i === length - 1 ? day : shift(offset(i + 2 - length),-1);
    const label = new Intl.DateTimeFormat("en-GB", { month: "short", day: monthly ? undefined : "numeric", timeZone: "UTC" })
      .format(new Date(start + "T00:00Z"));
    return { start, end, label };
  });
}
