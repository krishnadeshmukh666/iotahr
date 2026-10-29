import { z } from "zod";

export const istDate = (value: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
export const istTime = (value: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));

export function deviceTimeToUTC(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(value)) throw new Error("Invalid device time");
  const local = value.replace(" ", "T");
  const date = new Date(local + "+05:30");
  if (!Number.isFinite(date.getTime()) || new Date(date.getTime() + 19800000).toISOString().slice(0, 19) !== local) throw new Error("Invalid device time");
  return date.toISOString();
}

export const ingestSchema = z.object({
  device_serial: z.string().trim().min(1).max(100),
  punches: z.array(z.object({ biometric_id: z.string().trim().min(1).max(100), time: z.string().refine((v) => { try { deviceTimeToUTC(v); return true; } catch { return false; } }, "Invalid IST device time") })).min(1).max(1000),
});

export function dailyPunches(times: string[]) {
  const sorted = [...new Set(times)].map((t) => new Date(t).getTime()).sort((a, b) => a - b);
  const accepted: number[] = [];
  for (const time of sorted) {
    const previous = accepted.at(-1);
    if (previous === undefined || time - previous >= 60000) accepted.push(time);
  }
  const first = accepted[0];
  const last = accepted.at(-1);
  return { inTime: first === undefined ? null : new Date(first).toISOString(), outTime: first !== undefined && last !== undefined && last - first >= 300000 ? new Date(last).toISOString() : null };
}