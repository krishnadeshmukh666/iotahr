import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, UserCheck, UserX, CalendarDays, Wallet, Activity } from "lucide-react";
import { PageHeader, Panel, Stat, Empty, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => seo("Admin Dashboard", "Headcount, attendance, leave approvals and payroll at a glance."),
  component: AdminDashboard,
});

function AdminDashboard() {
  const today = new Date().toISOString().slice(0, 10);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const [emps, att, leaves, runs, audit] = await Promise.all([
        supabase.from("employees").select("id, status"),
        supabase.from("attendance_records").select("status").eq("work_date", today),
        supabase.from("leave_requests").select("id, status, employees(full_name), leave_types(name), from_date, to_date").eq("status", "pending").order("created_at", { ascending: false }).limit(5),
        supabase.from("payroll_runs").select("id, run_month, run_year, status").order("created_at", { ascending: false }).limit(1),
        supabase.from("audit_logs").select("action, entity, created_at").order("created_at", { ascending: false }).limit(8),
      ]);
      return {
        employees: emps.data ?? [],
        attendance: att.data ?? [],
        pendingLeaves: leaves.data ?? [],
        lastRun: runs.data?.[0] ?? null,
        audit: audit.data ?? [],
        auditDenied: !!audit.error,
      };
    },
  });

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading dashboard…</p>;

  const active = data.employees.filter((e) => e.status === "active").length;
  const present = data.attendance.filter((a) => a.status === "present").length;
  const absent = data.attendance.filter((a) => a.status === "absent").length;
  const onLeave = data.attendance.filter((a) => a.status === "leave").length;
  const monthName = data.lastRun ? new Date(data.lastRun.run_year, data.lastRun.run_month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" }) : null;

  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle={`Overview for ${fmtDate(today)}`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Headcount" value={active} icon={<Users className="h-4 w-4" />} hint="active employees" />
        <Stat label="Present today" value={present} icon={<UserCheck className="h-4 w-4" />} tone="success" />
        <Stat label="Absent today" value={absent} icon={<UserX className="h-4 w-4" />} tone="destructive" />
        <Stat label="On leave" value={onLeave} icon={<CalendarDays className="h-4 w-4" />} tone="warning" />
        <Stat label="Pending leave" value={data.pendingLeaves.length} icon={<CalendarDays className="h-4 w-4" />} tone="navy" hint="awaiting approval" />
        <Stat label="Last payroll" value={monthName ?? "—"} icon={<Wallet className="h-4 w-4" />} hint={data.lastRun ? data.lastRun.status : "no runs yet"} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Pending leave approvals">
          {data.pendingLeaves.length === 0 ? <Empty text="Nothing awaiting approval." /> : (
            <ul className="divide-y">
              {data.pendingLeaves.map((l: any) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium">{l.employees?.full_name ?? "Employee"}</p>
                    <p className="text-xs text-muted-foreground">{l.leave_types?.name} · {fmtDate(l.from_date)} – {fmtDate(l.to_date)}</p>
                  </div>
                  <StatusBadge status="Pending" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent activity" action={<Activity className="h-4 w-4 text-muted-foreground" />}>
          {data.auditDenied ? <Empty text="Audit log is visible to Super Admins only." /> :
            data.audit.length === 0 ? <Empty text="No activity recorded yet." /> : (
            <ul className="divide-y">
              {data.audit.map((a: any, i: number) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="capitalize">{a.action.replaceAll("_", " ")} <span className="text-muted-foreground">· {a.entity}</span></span>
                  <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
