/**
 * Time helpers — the single source of truth for date/timezone operations.
 * All other files must import from here. No `new Date()` for date arithmetic elsewhere.
 */

/**
 * Returns the current date as "YYYY-MM-DD" in the given IANA timezone.
 */
export const getTodayInTimezone = (tz: string): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
};

/**
 * Returns the current hour (0–23) in the given IANA timezone.
 */
export const getHourInTimezone = (tz: string): number => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "numeric",
    hour12: false,
  }).formatToParts(new Date());

  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  // Intl with hour12:false can return "24" for midnight in some environments
  const h = parseInt(hourStr, 10);
  return h === 24 ? 0 : h;
};

/**
 * Returns a JS Date set to local midnight (00:00:00) in the given timezone,
 * expressed as a UTC-based Date value. Useful for date comparisons.
 */
export const getTodayDate = (tz: string): Date => {
  const dateString = getTodayInTimezone(tz);
  // Parse YYYY-MM-DD as midnight UTC; caller treats it as local midnight
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/**
 * Formats any JS Date to "YYYY-MM-DD" using UTC values.
 * Use this when you already have a Date from getTodayDate().
 */
export const dateToDateString = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
