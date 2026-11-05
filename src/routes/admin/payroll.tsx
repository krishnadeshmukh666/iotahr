import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Lock, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent, setPayrollRunStatus } from "@/lib/admin/functions";
import { inr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/payroll")({
  head: () => seo("Payroll", "Salary structures, payroll runs and payslips."),
  component: PayrollPage,
});

const runBadge = (s: string) => s === "locked" ? "Closed" : s === "finalized" ? "Approved" : "Pending";

function PayrollPage() {
  const qc = useQueryClient();
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [runOpen, setRunOpen] = useState(false);
  const [lockRun, setLockRun] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: employees = [] } = useQuery({
    queryKey: ["admin-employees-active"],
    queryFn: async () => (await supabase.from("employees").select("id, full_name, employee_code").eq("status", "active").order("full_name")).data ?? [],
  });
  const { data: salaries = [], isLoading: loadingSal } = useQuery({
    queryKey: ["admin-salaries"],
    queryFn: async () => (await supabase.from("salary_structures").select("*, employees(full_name, employee_code)").order("effective_from", { ascending: false })).data ?? [],
  });
  const { data: runs = [], isLoading: loadingRuns } = useQuery({
    queryKey: ["admin-payroll-runs"],
    queryFn: async () => (await supabase.from("payroll_runs").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const { data: slips = [] } = useQuery({
    queryKey: ["admin-payslips"],
    queryFn: async () => (await supabase.from("payslips").select("*, employees(full_name, employee_code), payroll_runs(run_month, run_year)").order("id", { ascending: false })).data ?? [],
  });

  const addSalary = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("salary_structures").insert({
      employee_id: String(f.get("employee_id")),
      basic: Number(f.get("basic")), hra: Number(f.get("hra")),
      allowances: Number(f.get("allowances")), deductions: Number(f.get("deductions")),
      effective_from: String(f.get("effective_from")),
    });
    setBusy(false);
    if (error) return toast.error("Could not save salary structure");
    await logAuditEvent({ data: { action: "set_salary", entity: "salary_structures", entityId: String(f.get("employee_id")) } });
    toast.success("Salary structure saved");
    setSalaryOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-salaries"] });
  };

  const runPayroll = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const month = Number(f.get("month")), year = Number(f.get("year"));
    setBusy(true);
    const { data: run, error } = await supabase.from("payroll_runs").insert({ run_month: month, run_year: year, status: "draft" }).select().single();
    if (error || !run) { setBusy(false); return toast.error("A run for this month may already exist"); }
    // Generate a payslip per active employee from their latest salary structure.
    let created = 0;
    for (const emp of employees as any[]) {
      const sal = (salaries as any[]).find((s) => s.employee_id === emp.id);
      if (!sal) continue;
      const gross = Number(sal.basic) + Number(sal.hra) + Number(sal.allowances);
      const net = gross - Number(sal.deductions);
      const { error: slipErr } = await supabase.from("payslips").insert({ payroll_run_id: run.id, employee_id: emp.id, gross, deductions: Number(sal.deductions), net });
      if (!slipErr) created++;
    }
    setBusy(false);
    await logAuditEvent({ data: { action: "payroll_run_created", entity: "payroll_runs", entityId: run.id, metadata: { month, year, payslips: created } } });
    toast.success(`Payroll run created with ${created} payslips`);
    setRunOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-payroll-runs"] });
    qc.invalidateQueries({ queryKey: ["admin-payslips"] });
  };

  const changeStatus = async (run: any, status: "finalized" | "locked") => {
    try {
      await setPayrollRunStatus({ data: { runId: run.id, status } });
      toast.success(`Run ${status}`);
      qc.invalidateQueries({ queryKey: ["admin-payroll-runs"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not update run");
    }
    setLockRun(null);
  };

  const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const downloadSlip = async (slip: any) => {
    // Payslip PDFs live in the private bucket; download with a live permission check (no reusable link).
    if (slip.pdf_path) {
      const { data, error } = await supabase.storage.from("payslips").download(slip.pdf_path);
      if (!error && data) { const url = URL.createObjectURL(data); window.open(url, "_blank"); setTimeout(() => URL.revokeObjectURL(url), 60000); return; }
    }
    // Fallback: printable payslip (use the browser's Save as PDF).
    const w = window.open("", "_blank");
    if (!w) return;
    const month = new Date(slip.payroll_runs.run_year, slip.payroll_runs.run_month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
    w.document.write(`<html><head><title>Payslip ${esc(month)}</title><style>body{font-family:sans-serif;max-width:640px;margin:40px auto}table{width:100%;border-collapse:collapse}td{padding:8px;border-bottom:1px solid #ddd}h1{font-size:20px}</style></head><body>
      <h1>Iota Diagnostic Pvt. Ltd. — Payslip</h1><p>${esc(month)}</p>
      <table>
      <tr><td>Employee</td><td>${esc(slip.employees?.full_name)} (${esc(slip.employees?.employee_code)})</td></tr>
      <tr><td>Gross</td><td>${inr(slip.gross)}</td></tr>
      <tr><td>Deductions</td><td>${inr(slip.deductions)}</td></tr>
      <tr><td><b>Net pay</b></td><td><b>${inr(slip.net)}</b></td></tr>
      </table><script>window.print()</script></body></html>`);
    w.document.close();
    await logAuditEvent({ data: { action: "download_payslip", entity: "payslips", entityId: slip.id } });
  };

  return (
    <>
      <PageHeader title="Payroll" subtitle="Salary data is visible only to Payroll Admins and Super Admins"
        actions={<>
          <Button variant="outline" onClick={() => setSalaryOpen(true)}><Plus className="mr-2 h-4 w-4" />Salary structure</Button>
          <Button onClick={() => setRunOpen(true)}><Play className="mr-2 h-4 w-4" />New payroll run</Button>
        </>} />
      <Panel>
        <Tabs defaultValue="runs">
          <TabsList className="mb-4">
            <TabsTrigger value="runs">Payroll runs ({runs.length})</TabsTrigger>
            <TabsTrigger value="slips">Payslips ({slips.length})</TabsTrigger>
            <TabsTrigger value="salaries">Salary structures ({salaries.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="runs">
            {loadingRuns ? <p className="text-sm text-muted-foreground">Loading…</p> : runs.length === 0 ? <Empty text="No payroll runs yet." /> : (
              <DataTable head={["Month", "Status", "Created", ""]}>
                {runs.map((r: any) => (
                  <tr key={r.id}>
                    <td className="font-medium">{new Date(r.run_year, r.run_month - 1).toLocaleString("en-IN", { month: "long", year: "numeric" })}</td>
                    <td><StatusBadge status={runBadge(r.status)} /></td>
                    <td>{new Date(r.created_at).toLocaleDateString("en-IN")}</td>
                    <td>
                      <div className="flex gap-1">
                        {r.status === "draft" && <Button size="sm" variant="outline" onClick={() => changeStatus(r, "finalized")}>Finalize</Button>}
                        {r.status === "finalized" && <Button size="sm" variant="outline" onClick={() => setLockRun(r)}><Lock className="mr-1 h-4 w-4" />Lock month</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </DataTable>
            )}
          </TabsContent>
          <TabsContent value="slips">
            {slips.length === 0 ? <Empty text="No payslips generated yet." /> : (
              <DataTable head={["Employee", "Month", "Gross", "Deductions", "Net", ""]}>
                {slips.map((s: any) => (
                  <tr key={s.id}>
                    <td><p className="font-medium">{s.employees?.full_name}</p><p className="font-mono text-xs text-muted-foreground">{s.employees?.employee_code}</p></td>
                    <td>{new Date(s.payroll_runs.run_year, s.payroll_runs.run_month - 1).toLocaleString("en-IN", { month: "short", year: "numeric" })}</td>
                    <td>{inr(s.gross)}</td><td>{inr(s.deductions)}</td><td className="font-semibold">{inr(s.net)}</td>
                    <td><Button size="sm" variant="outline" onClick={() => downloadSlip(s)}><Download className="mr-1 h-4 w-4" />Payslip</Button></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </TabsContent>
          <TabsContent value="salaries">
            {loadingSal ? <p className="text-sm text-muted-foreground">Loading…</p> : salaries.length === 0 ? <Empty text="No salary structures yet." /> : (
              <DataTable head={["Employee", "Basic", "HRA", "Allowances", "Deductions", "Effective from"]}>
                {salaries.map((s: any) => (
                  <tr key={s.id}>
                    <td><p className="font-medium">{s.employees?.full_name}</p><p className="font-mono text-xs text-muted-foreground">{s.employees?.employee_code}</p></td>
                    <td>{inr(s.basic)}</td><td>{inr(s.hra)}</td><td>{inr(s.allowances)}</td><td>{inr(s.deductions)}</td>
                    <td className="whitespace-nowrap">{new Date(s.effective_from).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </DataTable>
            )}
          </TabsContent>
        </Tabs>
      </Panel>

      <Dialog open={salaryOpen} onOpenChange={setSalaryOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add salary structure</DialogTitle><DialogDescription>Monthly amounts in ₹.</DialogDescription></DialogHeader>
          <form onSubmit={addSalary} className="space-y-4">
            <Field label="Employee">
              <select name="employee_id" className="field" required>{employees.map((e: any) => <option key={e.id} value={e.id}>{e.full_name} ({e.employee_code})</option>)}</select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Basic"><input name="basic" type="number" min="0" className="field" required /></Field>
              <Field label="HRA"><input name="hra" type="number" min="0" className="field" required /></Field>
              <Field label="Allowances"><input name="allowances" type="number" min="0" className="field" defaultValue="0" /></Field>
              <Field label="Deductions"><input name="deductions" type="number" min="0" className="field" defaultValue="0" /></Field>
            </div>
            <Field label="Effective from"><input name="effective_from" type="date" className="field" required /></Field>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={runOpen} onOpenChange={setRunOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New payroll run</DialogTitle><DialogDescription>Generates a payslip for every active employee with a salary structure.</DialogDescription></DialogHeader>
          <form onSubmit={runPayroll} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Month"><select name="month" className="field" defaultValue={new Date().getMonth() + 1}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString("en-IN", { month: "long" })}</option>)}</select></Field>
              <Field label="Year"><input name="year" type="number" className="field" defaultValue={new Date().getFullYear()} required /></Field>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create run</Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!lockRun} onOpenChange={() => setLockRun(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Lock this payroll month?</AlertDialogTitle>
            <AlertDialogDescription>Locking is permanent — the run can no longer be edited or finalized again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => lockRun && changeStatus(lockRun, "locked")}>Lock month</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
