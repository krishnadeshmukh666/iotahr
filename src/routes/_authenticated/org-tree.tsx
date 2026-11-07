import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Search, Mail, Phone, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDbItems } from "@/lib/store";
import { Avatar, Field, PageHeader, Panel, useUser } from "@/components/hr/ui";
import { departments, employees as baseEmployees, type Employee } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/org-tree")({
  head: () => seo("Organization Tree", "Interactive reporting hierarchy of Iota Diagnostic."),
  component: Page,
});

type OrgEdit = { empId: string; designation: string; department: string; managerId: string | null };

/* Classic org-chart connectors: horizontal bar across siblings + vertical drops to each card */
const chartCss = `
.org-chart ul { display: flex; justify-content: center; position: relative; padding-top: 28px; }
.org-chart li { display: flex; flex-direction: column; align-items: center; position: relative; padding: 28px 10px 0; }
.org-chart li::before, .org-chart li::after { content: ""; position: absolute; top: 0; right: 50%; width: 50%; height: 28px; border-top: 2px solid var(--border); }
.org-chart li::after { right: auto; left: 50%; border-left: 2px solid var(--border); }
.org-chart li:only-child::before, .org-chart li:only-child::after { display: none; }
.org-chart li:only-child { padding-top: 0; }
.org-chart li:first-child::before, .org-chart li:last-child::after { border: 0 none; }
.org-chart li:last-child::before { border-right: 2px solid var(--border); border-radius: 0 6px 0 0; }
.org-chart li:first-child::after { border-radius: 6px 0 0 0; }
.org-chart ul ul::before { content: ""; position: absolute; top: 0; left: 50%; width: 0; height: 28px; border-left: 2px solid var(--border); }
`;

function Node({ e, depth, q, sel, setSel, all }: { all: Employee[]; e: Employee; depth: number; q: string; sel: string; setSel: (id: string) => void }) {
  const [open, setOpen] = useState(depth < 2);
  const kids = all.filter((x) => x.managerId === e.id);
  const match = q && (e.name + e.designation + e.department).toLowerCase().includes(q.toLowerCase());
  return (
    <li>
      <div className={cn("flex w-44 flex-col items-center gap-1 rounded-xl border bg-card p-3 text-center shadow-sm transition hover:border-primary", sel === e.id && "border-primary bg-accent", match && "ring-2 ring-warning")}>
        <button onClick={() => setSel(e.id)} className="flex flex-col items-center gap-1">
          <Avatar emp={e} size="sm" />
          <p className="text-sm font-semibold leading-tight">{e.name}</p>
          <p className="text-xs leading-tight text-muted-foreground">{e.designation}</p>
          <p className="text-[11px] text-muted-foreground/70">{e.department}</p>
        </button>
        {kids.length > 0 && (
          <button onClick={() => setOpen(!open)} className="mt-1 flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground hover:bg-accent" aria-label="Toggle reports">
            {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}{kids.length}
          </button>
        )}
      </div>
      {open && kids.length > 0 && <ul>{kids.map((k) => <Node key={k.id} all={all} e={k} depth={depth + 1} q={q} sel={sel} setSel={setSel} />)}</ul>}
    </li>
  );
}

function Page() {
  const user = useUser();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(user.id);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edits, setEdits] = useDbItems<OrgEdit>("org");
  const employees = baseEmployees.map((e) => { const o = edits.find((x) => x.empId === e.id); return o ? { ...e, designation: o.designation, department: o.department, managerId: o.managerId } : e; });
  const reports = (id: string) => employees.filter((e) => e.managerId === id);
  const canEdit = user.role !== "Employee";
  const [form, setForm] = useState<OrgEdit | null>(null);
  const underOf = (id: string): string[] => reports(id).flatMap((r) => [r.id, ...underOf(r.id)]);
  const saveEdit = () => {
    if (!form) return;
    if (!form.designation.trim()) return toast.error("Enter a position");
    if (form.managerId && (form.managerId === form.empId || underOf(form.empId).includes(form.managerId))) return toast.error("Someone can't report to themselves or to their own team member");
    setEdits((l) => [...l.filter((x) => x.empId !== form.empId), ...(l.filter((x) => x.empId === form.empId).map((x) => ({ ...x, ...form })).slice(0, 1).concat(l.some((x) => x.empId === form.empId) ? [] : [form]))]);
    toast.success("Organization tree updated"); setForm(null);
  };
  const s = employees.find((e) => e.id === sel)!;
  const mgr = employees.find((e) => e.id === s.managerId);
  const root = employees.filter((e) => !e.managerId);
  // Center the topmost card in view on load (the chart is wider than the panel)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  return (
    <>
      <style>{chartCss}</style>
      <PageHeader title="Organization Tree" subtitle={`${employees.length} people · click anyone to see details`} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <div className="relative mb-4 max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Highlight by name, role, department" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div ref={scrollRef} className="overflow-x-auto">
            <div className="org-chart inline-block pb-4">
              <ul className="!pt-0">{root.map((r) => <Node key={r.id} all={employees} e={r} depth={0} q={q} sel={sel} setSel={setSel} />)}</ul>
            </div>
          </div>
        </Panel>
        <Panel className="h-fit lg:sticky lg:top-24">
          <div className="text-center"><div className="flex justify-center"><Avatar emp={s} size="lg" /></div><p className="mt-3 font-semibold">{s.name}</p><p className="text-sm text-muted-foreground">{s.designation}</p></div>
          <dl className="mt-5 space-y-2 text-sm">
            {[["Employee ID", s.id], ["Department", s.department], ["Location", s.location], ["Joined", fmtDate(s.joined)], ["Reports to", mgr?.name ?? "—"], ["Direct reports", String(reports(s.id).length)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
          {canEdit && !form && <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setForm({ empId: s.id, designation: s.designation, department: s.department, managerId: s.managerId })}><Pencil className="mr-2 h-4 w-4" />Edit position</Button>}
          {canEdit && form && form.empId === s.id && (
            <div className="mt-4 space-y-3 rounded-lg border p-3">
              <Field label="Position"><input className="field" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></Field>
              <Field label="Department"><select className="field" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
              <Field label="Reports to"><select className="field" value={form.managerId ?? ""} onChange={(e) => setForm({ ...form, managerId: e.target.value || null })}><option value="">No one (top of tree)</option>{employees.filter((e) => e.id !== s.id).map((e) => <option key={e.id} value={e.id}>{e.name} — {e.designation}</option>)}</select></Field>
              <div className="flex gap-2"><Button size="sm" className="flex-1" onClick={saveEdit}>Save</Button><Button size="sm" variant="ghost" onClick={() => setForm(null)}>Cancel</Button></div>
            </div>
          )}
          <div className="mt-5 space-y-2 border-t pt-4 text-sm">
            <a href={`mailto:${s.email}`} className="flex items-center gap-2 text-primary hover:underline"><Mail className="h-4 w-4" />{s.email}</a>
            <p className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{s.phone}</p>
          </div>
        </Panel>
      </div>
    </>
  );
}
