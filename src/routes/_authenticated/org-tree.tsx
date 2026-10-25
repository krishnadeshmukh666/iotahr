import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronRight, Search, Mail, Phone } from "lucide-react";
import { Avatar, PageHeader, Panel, useUser } from "@/components/hr/ui";
import { employees, type Employee } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/org-tree")({
  head: () => seo("Organization Tree", "Interactive reporting hierarchy of Iota Diagnostic."),
  component: Page,
});

const reports = (id: string) => employees.filter((e) => e.managerId === id);

function Node({ e, depth, q, sel, setSel }: { e: Employee; depth: number; q: string; sel: string; setSel: (id: string) => void }) {
  const [open, setOpen] = useState(depth < 2);
  const kids = reports(e.id);
  const match = q && (e.name + e.designation + e.department).toLowerCase().includes(q.toLowerCase());
  return (
    <li>
      <div className={cn("flex items-center gap-2 rounded-lg border bg-card p-2 pr-3 transition hover:border-primary", sel === e.id && "border-primary bg-accent", match && "ring-2 ring-warning")}>
        <button onClick={() => setOpen(!open)} className={cn("rounded p-1 text-muted-foreground", !kids.length && "invisible")} aria-label="Toggle">{open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
        <button onClick={() => setSel(e.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar emp={e} size="sm" />
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{e.name}</p><p className="truncate text-xs text-muted-foreground">{e.designation} · {e.department}</p></div>
        </button>
        {kids.length > 0 && <span className="rounded-full bg-muted px-2 text-xs font-semibold text-muted-foreground">{kids.length}</span>}
      </div>
      {open && kids.length > 0 && <ul className="ml-5 mt-2 space-y-2 border-l pl-4">{kids.map((k) => <Node key={k.id} e={k} depth={depth + 1} q={q} sel={sel} setSel={setSel} />)}</ul>}
    </li>
  );
}

function Page() {
  const user = useUser();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(user.id);
  const s = employees.find((e) => e.id === sel)!;
  const mgr = employees.find((e) => e.id === s.managerId);
  const root = employees.filter((e) => !e.managerId);
  return (
    <>
      <PageHeader title="Organization Tree" subtitle={`${employees.length} people · click anyone to see details`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel>
          <div className="relative mb-4 max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Highlight by name, role, department" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <ul className="space-y-2">{root.map((r) => <Node key={r.id} e={r} depth={0} q={q} sel={sel} setSel={setSel} />)}</ul>
        </Panel>
        <Panel className="h-fit lg:sticky lg:top-24">
          <div className="text-center"><div className="flex justify-center"><Avatar emp={s} size="lg" /></div><p className="mt-3 font-semibold">{s.name}</p><p className="text-sm text-muted-foreground">{s.designation}</p></div>
          <dl className="mt-5 space-y-2 text-sm">
            {[["Employee ID", s.id], ["Department", s.department], ["Location", s.location], ["Joined", fmtDate(s.joined)], ["Reports to", mgr?.name ?? "—"], ["Direct reports", String(reports(s.id).length)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 space-y-2 border-t pt-4 text-sm">
            <a href={`mailto:${s.email}`} className="flex items-center gap-2 text-primary hover:underline"><Mail className="h-4 w-4" />{s.email}</a>
            <p className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{s.phone}</p>
          </div>
        </Panel>
      </div>
    </>
  );
}
