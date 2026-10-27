import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate, fmtTime12 } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/attendance")({
  head: () => seo("Attendance admin", "Daily and monthly attendance, regularization and CSV export."),
  component: AttendancePage,
});

function csvEscape(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function AttendancePage() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [edit, setEdit] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-attendance", month],
    queryFn: async () => {
      const from = `${month}-01`;
      const to = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).toISOString().slice(0, 10);
      return (await supabase.from("attendance_records").select("*, employees(full_name, employee_code)")
        .gte("work_date", from).lte("work_date", to).order("work_date", { ascending: false })).data ?? [];
    },
  });

  const exportCsv = () => {
    const head = ["Date", "Code", "Name", "In", "Out", "Status", "Regularized", "Reason"];
    const lines = rows.map((r: any) => [r.work_date, r.employees?.employee_code, r.employees?.full_name, r.in_time, r.out_time, r.status, r.regularized ? "yes" : "no", r.regularization_reason ?? ""].map(csvEscape).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `attendance-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    void logAuditEvent({ data: { action: "export_attendance_csv", entity: "attendance_records", metadata: { month } } });
    toast.success("CSV downloaded");
  };

  const saveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const reason = String(f.get("reason") ?? "").trim();
    if (!reason) return toast.error("A reason is required to edit attendance");
    setBusy(true);
    const day = edit.work_date;
    const inVal = String(f.get("in_time") ?? "");
    const outVal = String(f.get("out_time") ?? "");
    const { error } = await supabase.from("attendance_records").update({
      in_time: inVal ? new Date(`${day}T${inVal}:00`).toISOString() : null,
      out_time: outVal ? new Date(`${day}T${outVal}:00`).toISOString() : null,
      status: String(f.get("status")),
      regularized: true,
      regularization_reason: reason,
    }).eq("id", edit.id);
    setBusy(false);
    if (error) return toast.error("Could not save");
    await logAuditEvent({ data: { action: "regularize_attendance", entity: "attendance_records", entityId: edit.id, metadata: { reason } } });
    toast.success("Attendance updated");
    setEdit(null);
    qc.invalidateQueries({ queryKey: ["admin-attendance", month] });
  };

  return (
    <>
      <PageHeader title="Attendance" subtitle="Monthly view with regularization"
        actions={<>
          <input type="month" className="field w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
          <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
        </>} />
      <Panel>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <Empty text="No attendance records for this month." /> : (
          <DataTable head={["Date", "Employee", "In", "Out", "Status", "Regularized", ""]}>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{fmtDate(r.work_date)}</td>
                <td><p className="font-medium">{r.employees?.full_name}</p><p className="font-mono text-xs text-muted-foreground">{r.employees?.employee_code}</p></td>
                <td>{r.in_time ? fmtTime12(r.in_time) : "—"}</td>
                <td>{r.out_time ? fmtTime12(r.out_time) : "—"}</td>
                <td><StatusBadge status={r.status === "present" ? "Present" : r.status === "absent" ? "Absent" : r.status === "leave" ? "Leave" : r.status === "holiday" ? "Holiday" : "Pending"} /></td>
                <td className="max-w-48 truncate text-xs">{r.regularized ? r.regularization_reason : "—"}</td>
                <td><Button size="sm" variant="outline" onClick={() => setEdit(r)}>Edit</Button></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>

      <Dialog open={!!edit} onOpenChange={() => setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Regularize attendance</DialogTitle><DialogDescription>{edit?.employees?.full_name} · {edit && fmtDate(edit.work_date)}</DialogDescription></DialogHeader>
          {edit && (
            <form onSubmit={saveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Check in"><input name="in_time" type="time" className="field" defaultValue={edit.in_time?.slice(11, 16) ?? ""} /></Field>
                <Field label="Check out"><input name="out_time" type="time" className="field" defaultValue={edit.out_time?.slice(11, 16) ?? ""} /></Field>
              </div>
              <Field label="Status">
                <select name="status" className="field" defaultValue={edit.status}>
                  <option value="present">Present</option><option value="absent">Absent</option><option value="leave">Leave</option><option value="half_day">Half day</option><option value="holiday">Holiday</option>
                </select>
              </Field>
              <Field label="Reason (required)"><input name="reason" className="field" required placeholder="e.g. Forgot to punch in" /></Field>
              <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
