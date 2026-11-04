import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, useUser } from "@/components/hr/ui";
import { employees, holidays, toISO } from "@/lib/data";
import { useLeaves } from "@/lib/store";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";
import { displayLeaveType } from "@/lib/menstrual";

export const Route = createFileRoute("/_authenticated/leave-calendar")({
  head: () => seo("Leave Calendar", "Monthly and weekly view of approved leave, pending requests and holidays."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [leaves] = useLeaves();
  const [cursor, setCursor] = useState(() => new Date());
  const [view, setView] = useState<"month" | "week">("month");
  const [scope, setScope] = useState<"me" | "team">("me");
  const todayISO = toISO(new Date());

  const days: Date[] = [];
  if (view === "month") {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); days.push(d); }
  } else {
    const start = new Date(cursor); start.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
    for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); days.push(d); }
  }
  const shift = (n: number) => { const d = new Date(cursor); view === "month" ? d.setMonth(d.getMonth() + n) : d.setDate(d.getDate() + 7 * n); setCursor(d); };
  const relevant = leaves.filter((l) => scope === "team" || l.empId === user.id).filter((l) => l.status !== "Rejected" && l.status !== "Withdrawn");
  const eventsFor = (iso: string) => ({
    holiday: holidays.find((h) => h.date === iso),
    leaves: relevant.filter((l) => l.from <= iso && l.to >= iso),
  });

  return (
    <>
      <PageHeader title="Leave Calendar" subtitle="Approved, pending and holiday days at a glance" />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" onClick={() => shift(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="ghost" onClick={() => setCursor(new Date())}>Today</Button>
            <h2 className="ml-2 font-display text-lg font-semibold">{cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
          </div>
          <div className="flex gap-2">
            <Toggle value={scope} set={setScope} opts={[["me", "My leaves"], ["team", "Everyone"]]} />
            <Toggle value={view} set={setView} opts={[["month", "Month"], ["week", "Week"]]} />
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-4 text-xs">
          <Legend c="bg-success" t="Approved" /><Legend c="bg-warning" t="Pending" /><Legend c="bg-primary" t="Holiday" />
        </div>
        <div className="grid grid-cols-7 overflow-hidden rounded-lg border text-sm">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="border-b bg-muted/60 p-2 text-center text-xs font-semibold text-muted-foreground">{d}</div>)}
          {days.map((d) => {
            const iso = toISO(d);
            const ev = eventsFor(iso);
            const out = view === "month" && d.getMonth() !== cursor.getMonth();
            return (
              <div key={iso} className={cn("border-b border-r p-1.5", view === "month" ? "min-h-24" : "min-h-48", out && "bg-muted/30 text-muted-foreground", d.getDay() === 0 && "bg-muted/40")}>
                <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold", iso === todayISO && "bg-navy text-navy-foreground")}>{d.getDate()}</span>
                <div className="mt-1 space-y-1">
                  {ev.holiday && <div className="truncate rounded bg-primary/15 px-1.5 py-0.5 text-[11px] font-medium text-primary">{ev.holiday.name}</div>}
                  {ev.leaves.map((l) => (
                    <div key={l.id} title={l.reason} className={cn("truncate rounded px-1.5 py-0.5 text-[11px] font-medium", l.status === "Approved" ? "bg-success/15 text-success" : "bg-warning/25 text-warning-foreground")}>
                      {scope === "team" ? employees.find((e) => e.id === l.empId)?.name.split(" ").slice(-1)[0] + " · " : ""}{displayLeaveType(l.type, l.empId === user.id || user.role !== "Employee")}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </>
  );
}

function Legend({ c, t }: { c: string; t: string }) { return <span className="flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded-full", c)} />{t}</span>; }
function Toggle<T extends string>({ value, set, opts }: { value: T; set: (v: T) => void; opts: [T, string][] }) {
  return (
    <div className="flex rounded-lg border p-0.5">
      {opts.map(([v, l]) => <button key={v} onClick={() => set(v)} className={cn("rounded-md px-3 py-1.5 text-sm font-medium", value === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>)}
    </div>
  );
}
