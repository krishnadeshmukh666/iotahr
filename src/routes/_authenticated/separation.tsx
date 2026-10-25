import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, PageHeader, Panel, StatusBadge, useUser } from "@/components/hr/ui";
import { toISO } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { useSeparations } from "@/lib/store";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/separation")({
  head: () => seo("Separation", "Submit a resignation, see your last working day and track exit clearance."),
  component: Page,
});

const NOTICE_DAYS = 60;
const steps = ["Submitted", "Manager approval", "HR approval", "Asset clearance", "Full & final"];

function Page() {
  const user = useUser();
  const [list, setList] = useSeparations();
  const mine = list.find((s) => s.empId === user.id && s.status !== "Withdrawn");
  const today = toISO(new Date());
  const lwd = (() => { const d = new Date(); d.setDate(d.getDate() + NOTICE_DAYS); return toISO(d); })();
  const [f, setF] = useState({ reason: "Better opportunity", lastWorkingDay: lwd, comments: "" });
  const [err, setErr] = useState("");
  const step = mine ? (mine.status === "Approved" ? 3 : 1) : 0;

  return (
    <>
      <PageHeader title="Separation" subtitle={`Notice period: ${NOTICE_DAYS} days`} />
      {mine ? (
        <Panel title="Your resignation" action={<StatusBadge status={mine.status} />}>
          <div className="grid gap-4 text-sm sm:grid-cols-3">
            <div><p className="text-muted-foreground">Submitted on</p><p className="font-semibold">{fmtDate(mine.resignationDate)}</p></div>
            <div><p className="text-muted-foreground">Last working day</p><p className="font-semibold">{fmtDate(mine.lastWorkingDay)}</p></div>
            <div><p className="text-muted-foreground">Reason</p><p className="font-semibold">{mine.reason}</p></div>
          </div>
          <ol className="mt-6 grid gap-2 sm:grid-cols-5">
            {steps.map((s, i) => (
              <li key={s} className={cn("rounded-lg border p-3 text-sm", i <= step ? "border-primary bg-accent text-accent-foreground" : "text-muted-foreground")}>
                <span className="text-xs font-semibold">Step {i + 1}</span><p className="font-medium">{s}</p>
              </li>
            ))}
          </ol>
          {mine.status === "Pending" && <Button variant="outline" className="mt-6" onClick={() => { setList((l) => l.map((x) => (x.id === mine.id ? { ...x, status: "Withdrawn" } : x))); toast.success("Resignation withdrawn"); }}>Withdraw resignation</Button>}
        </Panel>
      ) : (
        <Panel title="Submit resignation" className="max-w-2xl">
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (f.lastWorkingDay <= today) return setErr("Last working day must be in the future");
            if (f.comments.trim().length < 10) return setErr("Please add a few words (min 10 characters)");
            setErr("");
            setList((l) => [...l, { id: `SP-${l.length + 1}`, empId: user.id, reason: f.reason, lastWorkingDay: f.lastWorkingDay, comments: f.comments, resignationDate: today, status: "Pending" }]);
            toast.success("Resignation submitted", { description: "HR will reach out to you." });
          }}>
            <Field label="Reason"><select className="field" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>{["Better opportunity", "Higher studies", "Relocation", "Personal reasons", "Health", "Other"].map((r) => <option key={r}>{r}</option>)}</select></Field>
            <Field label={`Requested last working day (default ${fmtDate(lwd)})`}><input type="date" className="field" value={f.lastWorkingDay} onChange={(e) => setF({ ...f, lastWorkingDay: e.target.value })} /></Field>
            <Field label="Comments" error={err}><textarea className="field h-28 py-2" value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} /></Field>
            <Button type="submit" variant="destructive">Submit resignation</Button>
          </form>
        </Panel>
      )}
    </>
  );
}
