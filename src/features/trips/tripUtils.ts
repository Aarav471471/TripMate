export function getLocalTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidISODate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatISODate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getInclusiveDayCount(startDate: string, endDate: string): number {
  const start = parseISODate(startDate);
  const end = parseISODate(endDate);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
}

export function computeDuration(startDate: string, endDate: string): string {
  const diffDays = getInclusiveDayCount(startDate, endDate);
  return diffDays === 1 ? "1 day" : `${diffDays} days`;
}

export function formatDateDisplay(startDate: string, endDate: string): string {
  const start = parseISODate(startDate);
  const end = parseISODate(endDate);
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  };
  if (startDate === endDate) {
    return start.toLocaleDateString("en-GB", opts);
  }
  return `${start.toLocaleDateString("en-GB", opts)} – ${end.toLocaleDateString("en-GB", opts)}`;
}

export function computeTripStatus(
  startDate: string,
  endDate: string
): "Upcoming" | "Ongoing" | "Completed" {
  const todayISO = getLocalTodayISO();
  if (todayISO < startDate) return "Upcoming";
  if (todayISO > endDate) return "Completed";
  return "Ongoing";
}

export function getRelativeTimingLabel(startDate: string, endDate: string): string {
  const todayISO = getLocalTodayISO();
  const today = parseISODate(todayISO).getTime();
  const start = parseISODate(startDate).getTime();
  const end = parseISODate(endDate).getTime();

  if (today < start) {
    const daysUntil = Math.round((start - today) / 86400000);
    if (daysUntil === 1) return "Starts tomorrow";
    return `Starts in ${daysUntil} days`;
  }
  if (today > end) {
    const daysSince = Math.round((today - end) / 86400000);
    if (daysSince === 1) return "Ended yesterday";
    return `Ended ${daysSince} days ago`;
  }
  const totalDays = getInclusiveDayCount(startDate, endDate);
  const currentDay = Math.round((today - start) / 86400000) + 1;
  if (totalDays === 1) return "Happening today";
  return `Day ${currentDay} of ${totalDays}`;
}

export function formatBudget(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    CAD: "C$",
    AUD: "A$",
  };
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const formatted = amount.toLocaleString(locale, { maximumFractionDigits: 0 });
  const sym = symbols[currency];
  return sym ? `${sym}${formatted}` : `${currency} ${formatted}`;
}

export function validateDateRange(startDate: string, endDate: string): boolean {
  if (!isValidISODate(startDate) || !isValidISODate(endDate)) return false;
  return startDate <= endDate;
}

export function isFutureOrToday(dateStr: string): boolean {
  if (!isValidISODate(dateStr)) return false;
  return dateStr >= getLocalTodayISO();
}
