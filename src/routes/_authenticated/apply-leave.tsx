import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge, useUser } from "@/components/hr/ui";
import { leaveTypes, toISO } from "@/lib/data";
import { daysBetween, fmtDate } from "@/lib/format";
import { leaveBalance } from "@/lib/hr";
import { nextId, useLeaves } from "@/lib/store";
import { seo } from "@/lib/seo";
import { checkMenstrualLeave, ML_KEY } from "@/lib/menstrual";
import { employees } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/apply-leave")({
  head: () => seo("Apply Leave", "Apply for casual, sick, earned or comp-off leave and track approval status."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [leaves, setLeaves] = useLeaves();
  const today = toISO(new Date());
  const [form, setForm] = useState({ type: "CL", from: today, to: today, halfDay: false, reason: "", attachment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const eligible = !!employees.find((e) => e.id === user.id)?.mlEligible;
  const balance = leaveBalance(leaves, user.id).filter((b) => b.key !== ML_KEY || eligible);
  const days = form.halfDay ? 0.5 : form.to >= form.from ? daysBetween(form.from, form.to) : 0;
  const sel = balance.find((b) => b.key === form.type)!;
  const mine = leaves.filter((l) => l.empId === user.id).sort((a, b) => b.appliedOn.localeCompare(a.appliedOn));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.to < form.from) er.to = "End date can't be before start date";
    if (sel.available !== null && days > sel.available - sel.pending) er.type = `Only ${sel.available - sel.pending} day(s) of ${sel.name} available`;
    if (form.type === ML_KEY) {
      const r = checkMenstrualLeave(leaves.filter((l) => l.empId === user.id), { from: form.from, to: form.halfDay ? form.from : form.to, days }, { eligible });
      if (r.error) er.type = r.nextEligible ? `${r.error} Next eligible date: ${fmtDate(r.nextEligible)}` : r.error;
    }
    if (form.reason.trim().length < 5) er.reason = "Please give a short reason (min 5 characters)";
    if (form.type === "SL" && days > 2 && !form.attachment) er.attachment = "Medical certificate required for sick leave over 2 days";
    if (leaves.some((l) => l.empId === user.id && ["Pending", "Approved"].includes(l.status) && l.from <= form.to && l.to >= form.from)) er.from = "Overlaps with an existing leave request";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setTimeout(() => {
      setLeaves((l) => [{ id: nextId("LV", l), empId: user.id, type: form.type, from: form.from, to: form.halfDay ? form.from : form.to, days, halfDay: form.halfDay, reason: form.reason, attachment: form.attachment || undefined, status: "Pending", appliedOn: today }, ...l]);
      setBusy(false);
      setForm({ ...form, reason: "", attachment: "", halfDay: false });
      toast.success("Leave request submitted", { description: "Your manager will review it shortly." });
    }, 500);
  };

  return (
    <>
      <PageHeader title="Apply Leave" subtitle="Plan time off and track your requests" />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {balance.map((b) => (
          <div key={b.key} className="rounded-xl border bg-card p-4 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{b.name}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{b.total === null ? <span className="text-lg font-medium text-muted-foreground">As earned</span> : <>{b.available}<span className="text-sm text-muted-foreground"> / {b.total}</span></>}</p>
            <p className="text-xs text-muted-foreground">{b.used} used{b.pending ? ` · ${b.pending} pending` : ""}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Panel title="New request">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Leave type" error={errors.type}>
              <select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{leaveTypes.filter((t) => t.key !== ML_KEY || eligible).map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}</select>
            </Field>
            {form.type === ML_KEY && <p className="text-xs text-muted-foreground">1 day per calendar month, at least 21 days apart. No carry-forward or encashment. Shown to your manager as "Personal Leave".</p>}
            {form.type === "CO" && <p className="text-xs text-muted-foreground">Comp Off is granted for each holiday or weekend day you worked, so there is no fixed annual count. HR confirms your available days before approval; it must be availed within 60 days of earning.</p>}
            <label className="flex items-center justify-between text-sm font-medium">Half day <Switch checked={form.halfDay} onCheckedChange={(v) => setForm({ ...form, halfDay: v })} /></label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="From" error={errors.from}><input type="date" className="field" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></Field>
              <Field label="To" error={errors.to}><input type="date" className="field" disabled={form.halfDay} value={form.halfDay ? form.from : form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></Field>
            </div>
            <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">Duration: <b>{days} day{days === 1 ? "" : "s"}</b></p>
            <Field label="Reason" error={errors.reason}><textarea className="field h-24 py-2" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Family function" /></Field>
            <Field label="Attachment (optional)" error={errors.attachment}>
              <label className="field cursor-pointer items-center gap-2 text-muted-foreground"><Paperclip className="h-4 w-4" /><span className="truncate">{form.attachment || "Upload document"}</span>
                <input type="file" className="hidden" onChange={(e) => setForm({ ...form, attachment: e.target.files?.[0]?.name ?? "" })} /></label>
            </Field>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit request</Button>
          </form>
        </Panel>
        <Panel title="My requests">
          {mine.length === 0 ? <Empty text="No leave requests yet." /> : (
            <DataTable head={["ID", "Type", "Dates", "Days", "Reason", "Status", ""]}>
              {mine.map((l) => (
                <tr key={l.id}>
                  <td className="font-mono text-xs">{l.id}</td><td>{l.type}</td>
                  <td className="whitespace-nowrap">{fmtDate(l.from)}{l.to !== l.from && ` – ${fmtDate(l.to)}`}</td>
                  <td>{l.days}</td><td className="max-w-48 truncate">{l.reason}</td><td><StatusBadge status={l.status} /></td>
                  <td>{l.status === "Pending" && <Button size="sm" variant="ghost" onClick={() => { setLeaves((x) => x.map((y) => (y.id === l.id ? { ...y, status: "Withdrawn" } : y))); toast("Request withdrawn"); }}>Withdraw</Button>}</td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
      </div>
    </>
  );
}
