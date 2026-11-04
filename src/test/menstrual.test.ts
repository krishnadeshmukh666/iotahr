import { describe, expect, it } from "vitest";
import { checkMenstrualLeave, displayLeaveType } from "@/lib/menstrual";

const prior = [{ type: "ML", from: "2026-10-20", to: "2026-10-20", days: 1, status: "Approved" }];
const one = (d: string) => ({ from: d, to: d, days: 1 });

describe("menstrual leave", () => {
  it("blocks ineligible employees", () => expect(checkMenstrualLeave([], one("2026-11-20"), { eligible: false }).error).not.toBeNull());
  it("allows max 1 day", () => expect(checkMenstrualLeave([], { from: "2026-11-20", to: "2026-11-21", days: 2 }, { eligible: true }).error).not.toBeNull());
  it("blocks second in same month", () => expect(checkMenstrualLeave(prior, one("2026-10-30"), { eligible: true }).error).not.toBeNull());
  it("blocks under 21 days and gives next date", () => {
    const r = checkMenstrualLeave(prior, one("2026-11-05"), { eligible: true });
    expect(r.nextEligible).toBe("2026-11-10");
  });
  it("allows at exactly 21 days", () => expect(checkMenstrualLeave(prior, one("2026-11-10"), { eligible: true }).error).toBeNull());
  it("HR override with reason bypasses gap", () => expect(checkMenstrualLeave(prior, one("2026-11-05"), { eligible: true, canOverride: true, overrideReason: "Medical note" }).error).toBeNull());
  it("employee cannot override", () => expect(checkMenstrualLeave(prior, one("2026-11-05"), { eligible: true, overrideReason: "Medical note" }).error).not.toBeNull());
  it("masks type for non-HR", () => expect(displayLeaveType("ML", false)).toBe("Personal Leave"));
});
