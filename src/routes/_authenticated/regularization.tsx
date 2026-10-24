import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge, useUser } from "@/components/hr/ui";
import { toISO } from "@/lib/data";
import { fmtDate, fmtTime12 } from "@/lib/format";
import { nextId, useRegs } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/regularization")({
  head: () => seo("Attendance Regularization", "Request corrections for missed or incorrect punches and track approvals."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [regs, setRegs] = useRegs();
  const today = toISO(new Date());
  const [f, setF] = useState({ date: "", inTime: "08:00", outTime: "20:00", reason: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const mine = regs.filter((r) => r.empId === user.id);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.date) er.date = "Select a date";
    else if (f.date > today) er.date = "Can't regularize a future date";
    else if ((Date.now() - new Date(f.date).getTime()) / 86400000 > 30) er.date = "Requests are allowed only for the last 30 days";
    if (f.outTime <= f.inTime) er.outTime = "Check-out must be after check-in";
    if (f.reason.trim().length < 5) er.reason = "Add a short reason";
    if (mine.some((r) => r.date === f.date && r.status === "Pending")) er.date = "A pending request already exists for this date";
    setErr(er);
    if (Object.keys(er).length) return;
    setRegs((r) => [{ id: nextId("RG", r), empId: user.id, ...f, status: "Pending" }, ...r]);
    setF({ date: "", inTime: "08:00", outTime: "20:00", reason: "" });
    toast.success("Regularization request submitted");
  };
  return (
    <>
      <PageHeader title="Attendance Regularization" subtitle="Fix missed punches within 30 days" />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Panel title="New request">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Date" error={err.date}><input type="date" max={today} className="field" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Check-in"><input type="time" className="field" value={f.inTime} onChange={(e) => setF({ ...f, inTime: e.target.value })} /></Field>
              <Field label="Check-out" error={err.outTime}><input type="time" className="field" value={f.outTime} onChange={(e) => setF({ ...f, outTime: e.target.value })} /></Field>
            </div>
            <Field label="Reason" error={err.reason}><textarea className="field h-24 py-2" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="e.g. Biometric device was down" /></Field>
            <Button type="submit" className="w-full">Submit</Button>
          </form>
        </Panel>
        <Panel title="My requests">
          {mine.length === 0 ? <Empty text="No regularization requests." /> : (
            <DataTable head={["ID", "Date", "In", "Out", "Reason", "Status"]}>
              {mine.map((r) => (
                <tr key={r.id}><td className="font-mono text-xs">{r.id}</td><td>{fmtDate(r.date)}</td><td>{fmtTime12(r.inTime)}</td><td>{fmtTime12(r.outTime)}</td><td className="max-w-56 truncate">{r.reason}</td><td><StatusBadge status={r.status} /></td></tr>
              ))}
            </DataTable>
          )}
        </Panel>
      </div>
    </>
  );
}
