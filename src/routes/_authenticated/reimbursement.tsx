import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, Empty, Field, PageHeader, Panel, Stat, StatusBadge, useUser } from "@/components/hr/ui";
import { toISO } from "@/lib/data";
import { fmtDate, inr } from "@/lib/format";
import { nextId, useReimb } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/reimbursement")({
  head: () => seo("Bill Reimbursement", "Submit expense claims with receipts and track reimbursement status."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [list, setList] = useReimb();
  const today = toISO(new Date());
  const [f, setF] = useState({ category: "Travel", amount: "", date: today, description: "", receipt: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const mine = list.filter((r) => r.empId === user.id);
  const sum = (s: string) => mine.filter((r) => r.status === s).reduce((a, r) => a + r.amount, 0);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    const amt = Number(f.amount);
    if (!amt || amt <= 0) er.amount = "Enter a valid amount";
    else if (amt > 50000) er.amount = "Claims above ₹50,000 need Finance pre-approval";
    if (f.date > today) er.date = "Expense date can't be in the future";
    if (!f.receipt) er.receipt = "Receipt is required";
    if (f.description.trim().length < 5) er.description = "Describe the expense";
    setErr(er);
    if (Object.keys(er).length) return;
    setList((l) => [{ id: nextId("RB", l), empId: user.id, category: f.category, amount: amt, date: f.date, description: f.description, receipt: f.receipt, status: "Pending" }, ...l]);
    setF({ ...f, amount: "", description: "", receipt: "" });
    toast.success("Claim submitted for approval");
  };
  return (
    <>
      <PageHeader title="Bill Reimbursement" subtitle="Claims are paid with the next payroll" />
      <div className="mb-6 grid grid-cols-3 gap-3"><Stat label="Pending" value={inr(sum("Pending"))} tone="warning" /><Stat label="Approved" value={inr(sum("Approved"))} /><Stat label="Paid" value={inr(sum("Paid"))} tone="success" /></div>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Panel title="New claim">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category"><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{["Travel", "Food", "Training", "Medical", "Internet", "Other"].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Amount (₹)" error={err.amount}><input type="number" min="0" className="field" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            </div>
            <Field label="Expense date" error={err.date}><input type="date" className="field" value={f.date} max={today} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Description" error={err.description}><textarea className="field h-20 py-2" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Field label="Receipt" error={err.receipt}>
              <label className="field cursor-pointer items-center gap-2 text-muted-foreground"><Paperclip className="h-4 w-4" /><span className="truncate">{f.receipt || "Upload receipt (PDF/JPG)"}</span>
                <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setF({ ...f, receipt: e.target.files?.[0]?.name ?? "" })} /></label>
            </Field>
            <Button type="submit" className="w-full">Submit claim</Button>
          </form>
        </Panel>
        <Panel title="My claims">
          {mine.length === 0 ? <Empty text="No claims yet." /> : (
            <DataTable head={["ID", "Date", "Category", "Description", "Amount", "Receipt", "Status"]}>
              {mine.map((r) => <tr key={r.id}><td className="font-mono text-xs">{r.id}</td><td>{fmtDate(r.date)}</td><td>{r.category}</td><td className="max-w-48 truncate">{r.description}</td><td className="font-semibold">{inr(r.amount)}</td><td className="text-xs text-muted-foreground">{r.receipt}</td><td><StatusBadge status={r.status} /></td></tr>)}
            </DataTable>
          )}
        </Panel>
      </div>
    </>
  );
}
