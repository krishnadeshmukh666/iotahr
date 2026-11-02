import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { DataTable, Field, PageHeader, Panel, useUser } from "@/components/hr/ui";
import { StaffOnly } from "@/components/hr/StaffOnly";
import { attendanceHistory, departments, employees, leaveTypes } from "@/lib/data";
import { downloadCSV } from "@/lib/format";
import { rankingScore } from "@/lib/hr";
import { useLeaves } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => seo("Reports", "Attendance, leave and employee reports with charts, filters and CSV export."),
  component: () => <StaffOnly><Page /></StaffOnly>,
});

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function Page() {
  const user = useUser();
  const staff = user.role !== "Employee";
  const [leaves] = useLeaves();
  const [dept, setDept] = useState(staff ? "All" : user.department);
  const [range, setRange] = useState(30);
  const pool = employees.filter((e) => (dept === "All" || e.department === dept) && (staff || e.department === user.department));
  const rows = useMemo(() => pool.map((e) => {
    const h = attendanceHistory(e.id, range);
    const r = rankingScore(h);
    return { e, present: h.filter((d) => d.status === "Present").length, late: h.filter((d) => d.status === "Late").length, absent: h.filter((d) => d.status === "Absent").length, leave: h.filter((d) => d.status === "Leave").length, avg: r.avgHours };
  }), [pool, range]);
  const byDept = departments.map((d) => ({ dept: d, count: employees.filter((e) => e.department === d).length }));
  const leaveMix = leaveTypes.map((t) => ({ name: t.name, value: leaves.filter((l) => l.type === t.key && l.status === "Approved" && pool.some((p) => p.id === l.empId)).reduce((s, l) => s + l.days, 0) }));

  return (
    <>
      <PageHeader title="Reports" subtitle={staff ? "Organisation-wide analytics" : `${user.department} team analytics`}
        actions={<Button variant="outline" onClick={() => downloadCSV(`attendance_report_${dept}_${range}d.csv`, [["Employee ID", "Name", "Department", "Present", "Late", "Absent", "Leave", "Avg Hours"], ...rows.map((r) => [r.e.id, r.e.name, r.e.department, r.present, r.late, r.absent, r.leave, r.avg.toFixed(2)])])}><Download className="mr-2 h-4 w-4" />Export CSV</Button>} />
      <Panel className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
          <Field label="Department"><select className="field" value={dept} disabled={!staff} onChange={(e) => setDept(e.target.value)}><option>All</option>{departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Period"><select className="field" value={range} onChange={(e) => setRange(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></Field>
        </div>
      </Panel>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Attendance by employee">
          <div className="h-72"><ResponsiveContainer><BarChart data={rows.map((r) => ({ name: r.e.name.replace("Dr. ", "").split(" ")[0], Present: r.present, Late: r.late, Absent: r.absent }))}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="name" fontSize={11} tickLine={false} /><YAxis fontSize={11} width={28} tickLine={false} /><Tooltip /><Legend />
            <Bar dataKey="Present" stackId="a" fill="var(--chart-1)" /><Bar dataKey="Late" stackId="a" fill="var(--chart-4)" /><Bar dataKey="Absent" stackId="a" fill="var(--chart-5)" radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Panel>
        <Panel title={staff ? "Headcount & leave mix" : "Approved leave mix"}>
          <div className="grid h-72 grid-cols-1 sm:grid-cols-2">
            <ResponsiveContainer><PieChart><Pie data={leaveMix} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>{leaveMix.map((_, i) => <Cell key={i} fill={colors[i]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
            {staff && <ResponsiveContainer><BarChart data={byDept} layout="vertical"><XAxis type="number" hide /><YAxis type="category" dataKey="dept" fontSize={11} width={90} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="count" fill="var(--chart-2)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>}
          </div>
        </Panel>
      </div>
      <Panel title="Detailed report">
        <DataTable head={["Employee", "Department", "Present", "Late", "Absent", "Leave", "Avg hrs"]}>
          {rows.map((r) => <tr key={r.e.id}><td><p className="font-medium">{r.e.name}</p><p className="text-xs text-muted-foreground">{r.e.id}</p></td><td>{r.e.department}</td><td>{r.present}</td><td>{r.late}</td><td>{r.absent}</td><td>{r.leave}</td><td>{r.avg.toFixed(1)}</td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}
