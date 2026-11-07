import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { DataTable, PageHeader, Panel, Stat } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { downloadCSV } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/reports")({
  head: () => seo("Reports & org chart", "Headcount, pending requests and the reporting structure."),
  component: ReportsPage,
});

type Emp = { id: string; full_name: string; employee_code: string; department: string; designation: string; manager_id: string | null; status: string };

function Tree({ all, parent, depth = 0 }: { all: Emp[]; parent: string | null; depth?: number }) {
  const kids = all.filter((e) => e.manager_id === parent || (parent === null && e.manager_id && !all.some((m) => m.id === e.manager_id)));
  if (!kids.length) return null;
  return (
    <ul className={depth ? "ml-5 border-l pl-4" : ""}>
      {kids.map((e) => (
        <li key={e.id} className="py-1">
          <div className="inline-flex flex-col rounded-lg border bg-card px-3 py-1.5 text-sm shadow-card">
            <span className="font-medium">{e.full_name}</span>
            <span className="text-xs text-muted-foreground">{e.designation} · {e.department}</span>
          </div>
          <Tree all={all} parent={e.id} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}

function ReportsPage() {
  const { data } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: async () => {
      const [emps, items, leaves] = await Promise.all([
        supabase.from("employees").select("id, full_name, employee_code, department, designation, manager_id, status"),
        supabase.from("hr_items").select("kind, status"),
        supabase.from("leave_requests").select("status"),
      ]);
      return { emps: (emps.data ?? []) as Emp[], items: items.data ?? [], leaves: leaves.data ?? [] };
    },
  });
  if (!data) return <p className="text-sm text-muted-foreground">Loading reports…</p>;
  const active = data.emps.filter((e) => e.status === "active");
  const byDept = Object.entries(active.reduce<Record<string, number>>((a, e) => ((a[e.department] = (a[e.department] ?? 0) + 1), a), {})).map(([department, count]) => ({ department, count }));
  const pending = (k: string, s = "Pending") => data.items.filter((i) => i.kind === k && i.status === s).length;
  return (
    <>
      <PageHeader title="Reports" subtitle="Live company figures" actions={<Button variant="outline" onClick={() => downloadCSV("employees.csv", [["Code", "Name", "Department", "Designation", "Status"], ...data.emps.map((e) => [e.employee_code, e.full_name, e.department, e.designation, e.status])])}><Download className="mr-2 h-4 w-4" />Export employees</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat label="Active staff" value={active.length} />
        <Stat label="Inactive" value={data.emps.length - active.length} tone="navy" />
        <Stat label="Pending leave" value={data.leaves.filter((l) => l.status === "pending").length} tone="warning" />
        <Stat label="Pending claims" value={pending("reimb")} tone="warning" />
        <Stat label="Open tickets" value={pending("tickets", "Open") + pending("tickets", "In Progress")} tone="destructive" />
        <Stat label="Resignations" value={pending("separations")} tone="warning" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Headcount by department">
          <div className="h-64"><ResponsiveContainer><BarChart data={byDept}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="department" fontSize={11} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="var(--chart-1)" radius={4} /></BarChart></ResponsiveContainer></div>
          <DataTable head={["Department", "Active staff"]}>{byDept.map((d) => <tr key={d.department}><td>{d.department}</td><td>{d.count}</td></tr>)}</DataTable>
        </Panel>
        <Panel title="Org chart">
          {active.length === 0 ? <p className="text-sm text-muted-foreground">No employees yet.</p> : <div className="max-h-[520px] overflow-auto"><Tree all={active} parent={null} /></div>}
        </Panel>
      </div>
    </>
  );
}
