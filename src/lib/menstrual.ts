// Menstrual leave rules (mirrored server-side by the enforce_menstrual_leave DB trigger).
export const ML_KEY = "ML";
export const ML_GAP_DAYS = 21;
export const ML_MASK_LABEL = "Personal Leave";

type Req = { from: string; to: string; days: number; status: string; type: string };
const dayMs = 86400000;
const toDate = (iso: string) => new Date(iso + "T00:00:00Z");
const addDays = (iso: string, n: number) => new Date(toDate(iso).getTime() + n * dayMs).toISOString().slice(0, 10);

/** Returns an error message, or null when the request is allowed. */
export function checkMenstrualLeave(
  existing: Req[],
  req: { from: string; to: string; days: number },
  opts: { eligible: boolean; overrideReason?: string; canOverride?: boolean },
): { error: string | null; nextEligible?: string } {
  if (!opts.eligible) return { error: "You are not eligible for this leave type." };
  if (req.from !== req.to || req.days > 1) return { error: "Limited to 1 day per request." };
  const active = existing.filter((r) => r.type === ML_KEY && ["Pending", "Approved"].includes(r.status));
  if (active.some((r) => r.from.slice(0, 7) === req.from.slice(0, 7))) return { error: "Only 1 day allowed per calendar month." };
  const last = active.map((r) => r.from).filter((d) => d <= req.from).sort().pop();
  if (last && (toDate(req.from).getTime() - toDate(last).getTime()) / dayMs < ML_GAP_DAYS) {
    const nextEligible = addDays(last, ML_GAP_DAYS);
    if (opts.canOverride && (opts.overrideReason ?? "").trim().length >= 5) return { error: null };
    return { error: `Last request was under ${ML_GAP_DAYS} days ago.`, nextEligible };
  }
  return { error: null };
}

/** Real type only for HR/Admin; everyone else sees a neutral label. */
export const displayLeaveType = (type: string, canSeeReal: boolean) => (type === ML_KEY && !canSeeReal ? ML_MASK_LABEL : type);
