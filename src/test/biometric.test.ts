import { describe, expect, it } from "vitest";
import { dailyPunches, deviceTimeToUTC, ingestSchema, istDate } from "@/lib/biometric";

describe("biometric attendance rules", () => {
  it("interprets device time in IST", () => expect(deviceTimeToUTC("2026-10-29 09:03:11")).toBe("2026-10-29T03:33:11.000Z"));
  it("uses the IST date across UTC midnight", () => expect(istDate("2026-10-28T19:00:00Z")).toBe("2026-10-29"));
  it("rejects impossible dates", () => expect(ingestSchema.safeParse({ device_serial: "ABC123", punches: [{ biometric_id: "12", time: "2026-02-30 09:00:00" }] }).success).toBe(false));
  it("takes earliest and latest punches regardless of order", () => expect(dailyPunches(["2026-10-29T12:30:00Z", "2026-10-29T03:30:00Z"])).toEqual({ inTime: "2026-10-29T03:30:00.000Z", outTime: "2026-10-29T12:30:00.000Z" }));
  it("does not set checkout below five minutes", () => expect(dailyPunches(["2026-10-29T03:30:00Z", "2026-10-29T03:34:59Z"]).outTime).toBeNull());
  it("sets checkout at exactly five minutes", () => expect(dailyPunches(["2026-10-29T03:30:00Z", "2026-10-29T03:35:00Z"]).outTime).toBe("2026-10-29T03:35:00.000Z"));
  it("ignores repeats within one minute", () => expect(dailyPunches(["2026-10-29T03:30:00Z", "2026-10-29T03:34:30Z", "2026-10-29T03:35:10Z"]).outTime).toBeNull());
  it("is repeat-safe for duplicate uploads", () => { const times = ["2026-10-29T03:30:00Z", "2026-10-29T12:30:00Z"]; expect(dailyPunches([...times, ...times])).toEqual(dailyPunches(times)); });
});