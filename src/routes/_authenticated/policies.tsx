import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileText, Search, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, PageHeader } from "@/components/hr/ui";
import { policies } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/policies")({
  head: () => seo("Organization Policies", "Searchable Iota Diagnostic policies on attendance, leave, conduct, safety and IT."),
  component: Page,
});

function Page() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<(typeof policies)[number] | null>(null);
  const list = policies.filter((p) => (p.title + p.summary + p.body + p.category).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Organization Policies" subtitle={`${policies.length} policies`} />
      <div className="relative mb-4 max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Search policies" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length === 0 ? <Empty text="No policies match your search." /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <button key={p.id} onClick={() => setOpen(p)} className="rounded-xl border bg-card p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-primary">
              <div className="flex items-center justify-between"><span className="rounded-lg bg-primary/12 p-2 text-primary"><FileText className="h-5 w-5" /></span><span className="text-xs text-muted-foreground">{p.category}</span></div>
              <h3 className="mt-3 font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
              <p className="mt-3 text-xs text-muted-foreground">Updated {fmtDate(p.updated)}</p>
            </button>
          ))}
        </div>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{open?.title}</DialogTitle><DialogDescription>{open?.id} · {open?.category} · Updated {open && fmtDate(open.updated)}</DialogDescription></DialogHeader>
          <div className="space-y-2 rounded-lg border bg-muted/40 p-5 text-sm leading-relaxed">{open?.body.split("\n").map((l, i) => <p key={i}>{l}</p>)}</div>
          <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
