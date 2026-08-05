import { format } from "date-fns";

/** Join class names, filtering falsy values. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Local date as YYYY-MM-DD (input value format for <input type="date">). */
export function toDateInputValue(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

/** Parse a YYYY-MM-DD input value into a Date at local noon (tz-safe). */
export function fromDateInputValue(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0);
}

export function formatDateShort(iso: string | Date): string {
  return format(new Date(iso), "MMM d");
}

export function formatDateFull(iso: string | Date): string {
  return format(new Date(iso), "EEE, MMM d yyyy");
}

export function formatNumber(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return n.toFixed(digits);
}

/** Estimated 1RM via the Epley formula. */
export function epley(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** HTTP error helper for route handlers. */
export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return Response.json({ error: message, ...extra }, { status });
}
