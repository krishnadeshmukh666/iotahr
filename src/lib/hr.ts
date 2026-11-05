import { leaveTypes, SHIFT_HOURS, type LeaveRequest, type AttendanceDay } from "./data";

export function leaveBalance(leaves: LeaveRequest[], empId: string) {
  return leaveTypes.map((t) => {
    const used = leaves.filter((l) => l.empId === empId && l.type === t.key && l.status === "Approved").reduce((s, l) => s + l.days, 0);
    const pending = leaves.filter((l) => l.empId === empId && l.type === t.key && l.status === "Pending").reduce((s, l) => s + l.days, 0);
    return { ...t, used, pending, available: t.total === null ? null : t.total - used };
  });
}

/** Score used on the Ranking page: 50% attendance rate, 30% punctuality, 20% average hours vs the 9h shift. */
export function rankingScore(days: AttendanceDay[]) {
  const working = days.filter((d) => !["Weekend", "Holiday"].includes(d.status));
  const present = working.filter((d) => d.status === "Present" || d.status === "Late");
  const onTime = present.filter((d) => d.status === "Present");
  const attendance = working.length ? present.length / working.length : 0;
  const punctuality = present.length ? onTime.length / present.length : 0;
  const avgHours = present.length ? present.reduce((s, d) => s + d.hours, 0) / present.length : 0;
  const hoursScore = Math.min(1, avgHours / SHIFT_HOURS);
  return {
    attendance, punctuality, avgHours,
    score: Math.round((attendance * 0.5 + punctuality * 0.3 + hoursScore * 0.2) * 1000) / 10,
  };
}

export function streak(days: AttendanceDay[]) {
  let s = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.status === "Weekend" || d.status === "Holiday") continue;
    if (d.status === "Present" || d.status === "Late") s++; else break;
  }
  return s;
}
