import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, PageHeader, Panel, Stat, useUser } from "@/components/hr/ui";
import { payslip, type Employee } from "@/lib/data";
import { inr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/payslips")({
  head: () => seo("Payslips", "Monthly salary breakdown, deductions and payslip downloads in ₹."),
  component: Page,
});

const months = Array.from({ length: 9 }, (_, i) => { const d = new Date(2026, 8 - i, 1); return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }); });

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function printSlip(emp: Employee, month: string) {
  const p = payslip(emp, month);
  const rows = (l: [string, number][]) => l.map(([k, v]) => `<tr><td>${esc(k)}</td><td style="text-align:right">${esc(inr(v))}</td></tr>`).join("");
  const w = window.open("", "_blank");
  if (!w) return toast.error("Allow pop-ups to download the PDF");
  w.document.write(`<html><head><title>Payslip ${esc(month)} - ${esc(emp.name)}</title><style>body{font-family:Arial;padding:32px;color:#1e2a44}h1{margin:0}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #ccd;padding:6px 10px;font-size:13px}.g{display:grid;grid-template-columns:1fr 1fr;gap:24px}</style></head><body>
  <h1>Iota Diagnostic Pvt. Ltd.</h1><p>Payslip for ${esc(month)}</p>
  <p><b>${esc(emp.name)}</b> (${esc(emp.id)}) · ${esc(emp.designation)} · ${esc(emp.department)}</p>
  <div class="g"><div><h3>Earnings</h3><table>${rows(p.earnings)}<tr><th>Gross</th><th style="text-align:right">${inr(p.gross)}</th></tr></table></div>
  <div><h3>Deductions</h3><table>${rows(p.deductions)}<tr><th>Total</th><th style="text-align:right">${inr(p.totalDeductions)}</th></tr></table></div></div>
  <h2>Net pay: ${inr(p.net)}</h2><p style="font-size:11px;color:#667">This is a system-generated payslip and does not require a signature.</p>
  <script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

function Page() {
  const user = useUser();
  const [view, setView] = useState<string | null>(null);
  const cur = payslip(user, months[0]);
  const p = view ? payslip(user, view) : null;
  return (
    <>
      <PageHeader title="Payslips" subtitle="Salary is credited on the last working day of each month" />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Gross / month" value={inr(cur.gross)} />
        <Stat label="Deductions" value={inr(cur.totalDeductions)} tone="destructive" />
        <Stat label="Net pay" value={inr(cur.net)} tone="success" />
        <Stat label="YTD net (9 mo)" value={inr(cur.net * 9)} tone="navy" />
      </div>
      <Panel title="Payslip history">
        <DataTable head={["Month", "Gross", "Deductions", "Net pay", ""]}>
          {months.map((m) => (
            <tr key={m}>
              <td className="font-medium">{m}</td><td>{inr(cur.gross)}</td><td>{inr(cur.totalDeductions)}</td><td className="font-semibold">{inr(cur.net)}</td>
              <td className="text-right whitespace-nowrap">
                <Button size="sm" variant="ghost" onClick={() => setView(m)}><Eye className="mr-1 h-4 w-4" />Preview</Button>
                <Button size="sm" variant="outline" onClick={() => printSlip(user, m)}><Download className="mr-1 h-4 w-4" />PDF</Button>
              </td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Payslip · {view}</DialogTitle></DialogHeader>
          {p && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{user.name} · {user.id} · {user.designation}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {([["Earnings", p.earnings, p.gross], ["Deductions", p.deductions, p.totalDeductions]] as const).map(([t, l, tot]) => (
                  <div key={t} className="rounded-lg border p-3">
                    <p className="mb-2 text-sm font-semibold">{t}</p>
                    {l.map(([k, v]) => <div key={k} className="flex justify-between py-1 text-sm"><span className="text-muted-foreground">{k}</span><span>{inr(v)}</span></div>)}
                    <div className="mt-2 flex justify-between border-t pt-2 text-sm font-semibold"><span>Total</span><span>{inr(tot)}</span></div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-lg bg-accent p-4"><span className="font-medium">Net pay</span><span className="font-display text-2xl font-semibold">{inr(p.net)}</span></div>
              <Button className="w-full" onClick={() => printSlip(user, view!)}><Download className="mr-2 h-4 w-4" />Download PDF</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
