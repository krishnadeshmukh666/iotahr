import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, Empty, Field, PageHeader, Panel, Stat, StatusBadge, useUser } from "@/components/hr/ui";
import { attendanceHistory, LATE_AFTER, toISO, type AttendanceDay } from "@/lib/data";
import { downloadCSV, fmtDate, fmtTime12 } from "@/lib/format";
import { usePunch } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/attendance")({
  head: () => seo("My In-Out", "Daily check-in and check-out records with working hours and status."),
  component: Page,
});

const t24 = (ms: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(ms);

function Page() {
  const user = useUser();
  const [punches] = usePunch(user.id);
  const today = new Date();
  const start = new Date(); start.setDate(start.getDate() - 30);
  const [from, setFrom] = useState(toISO(start));
  const [to, setTo] = useState(toISO(today));
  const [status, setStatus] = useState("All");
  const all = useMemo(() => {
    const base: AttendanceDay[] = attendanceHistory(user.id, 90);
    const p = punches.find((x) => x.date === toISO(today));
    if (p?.inAt) {
      const inT = t24(p.inAt), outT = p.outAt ? t24(p.outAt) : null;
      base.push({ date: p.date, in: inT, out: outT, hours: p.outAt ? +((p.outAt - p.inAt) / 3600000).toFixed(2) : 0, status: inT > LATE_AFTER ? "Late" : "Present" });
    }
    return base.reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, punches]);
  const rows = all.filter((d) => d.date >= from && d.date <= to && (status === "All" || d.status === status));
  const worked = rows.filter((d) => d.hours > 0);
  return (
    <>
      <PageHeader title="My In-Out" subtitle="Your daily attendance log"
        actions={<Button variant="outline" onClick={() => downloadCSV(`attendance_${user.id}.csv`, [["Date", "In", "Out", "Hours", "Status"], ...rows.map((r) => [fmtDate(r.date), r.in ?? "", r.out ?? "", r.hours, r.status])])}><Download className="mr-2 h-4 w-4" />Export CSV</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Days worked" value={worked.length} />
        <Stat label="Total hours" value={worked.reduce((s, d) => s + d.hours, 0).toFixed(1)} tone="navy" />
        <Stat label="Late marks" value={rows.filter((d) => d.status === "Late").length} tone="warning" />
        <Stat label="Absent" value={rows.filter((d) => d.status === "Absent").length} tone="destructive" />
      </div>
      <Panel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field label="From"><input type="date" className="field" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className="field" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label="Status"><select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>{["All", "Present", "Late", "Absent", "Leave", "Holiday", "Weekend"].map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
        {rows.length === 0 ? <Empty text="No records for the selected filters." /> : (
          <DataTable head={["Date", "Day", "Check-in", "Check-out", "Hours", "Status"]}>
            {rows.map((r) => (
              <tr key={r.date}>
                <td className="font-medium">{fmtDate(r.date)}</td>
                <td>{new Date(r.date).toLocaleDateString("en-IN", { weekday: "short" })}</td>
                <td>{fmtTime12(r.in)}</td><td>{fmtTime12(r.out)}</td>
                <td>{r.hours ? r.hours.toFixed(2) + " h" : "—"}</td>
                <td><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </>
  );
}
