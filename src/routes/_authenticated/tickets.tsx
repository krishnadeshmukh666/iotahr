import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, Field, PageHeader, Panel, StatusBadge, useUser } from "@/components/hr/ui";
import { employees, toISO, type Ticket } from "@/lib/data";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { nextId, useTickets } from "@/lib/store";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/tickets")({
  head: () => seo("Tickets", "Raise and track HR, IT, Admin and Finance support tickets."),
  component: Page,
});

function Page() {
  const user = useUser();
  const staff = user.role !== "Employee";
  const [tickets, setTickets] = useTickets();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");
  const [reply, setReply] = useState("");
  const [f, setF] = useState({ category: "IT" as Ticket["category"], subject: "", description: "", priority: "Medium" as Ticket["priority"] });
  const list = tickets.filter((t) => (staff || t.empId === user.id) && (filter === "All" || t.status === filter));
  const cur = tickets.find((t) => t.id === sel);
  const update = (id: string, p: Partial<Ticket>) => setTickets((l) => l.map((t) => (t.id === id ? { ...t, ...p } : t)));

  return (
    <>
      <PageHeader title="Tickets" subtitle={staff ? "All employee tickets" : "Get help from HR, IT, Admin or Finance"} actions={<Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />New ticket</Button>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel action={<select className="field w-40" value={filter} onChange={(e) => setFilter(e.target.value)}>{["All", "Open", "In Progress", "Resolved", "Closed"].map((s) => <option key={s}>{s}</option>)}</select>} title="Tickets">
          {list.length === 0 ? <Empty text="No tickets." /> : (
            <ul className="space-y-2">
              {list.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setSel(t.id)} className={cn("w-full rounded-lg border p-3 text-left transition hover:border-primary", sel === t.id && "border-primary bg-accent")}>
                    <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs text-muted-foreground">{t.id} · {t.category}</span><StatusBadge status={t.status} /></div>
                    <p className="mt-1 font-medium">{t.subject}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(t.createdOn)} · {t.priority} priority{staff && ` · ${employees.find((e) => e.id === t.empId)?.name}`}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={cur ? cur.subject : "Conversation"}>
          {!cur ? <Empty text="Select a ticket to view details." /> : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2"><StatusBadge status={cur.status} /><StatusBadge status={cur.priority} /></div>
              <p className="rounded-lg bg-muted p-3 text-sm">{cur.description}</p>
              <ul className="space-y-3">
                {cur.replies.map((r, i) => (
                  <li key={i} className="rounded-lg border p-3 text-sm"><p className="text-xs text-muted-foreground"><b className="text-foreground">{r.by}</b> · {fmtDateTime(r.at)}</p><p className="mt-1">{r.text}</p></li>
                ))}
              </ul>
              {cur.status !== "Closed" && (
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; update(cur.id, { replies: [...cur.replies, { by: user.name, text: reply, at: new Date().toISOString() }], status: staff && cur.status === "Open" ? "In Progress" : cur.status }); setReply(""); toast.success("Reply sent"); }}>
                  <input className="field" placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
                  <Button type="submit" size="icon" aria-label="Send"><Send className="h-4 w-4" /></Button>
                </form>
              )}
              <div className="flex flex-wrap gap-2">
                {staff && cur.status !== "Resolved" && <Button variant="outline" size="sm" onClick={() => { update(cur.id, { status: "Resolved" }); toast.success("Marked resolved"); }}>Mark resolved</Button>}
                {cur.status !== "Closed" && <Button variant="ghost" size="sm" onClick={() => update(cur.id, { status: "Closed" })}>Close ticket</Button>}
              </div>
            </div>
          )}
        </Panel>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New ticket</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (f.subject.trim().length < 4 || f.description.trim().length < 10) return toast.error("Add a subject and a description (min 10 characters)");
            const id = nextId("TK", tickets);
            setTickets((l) => [{ id, empId: user.id, ...f, status: "Open", createdOn: toISO(new Date()), replies: [] }, ...l]);
            setOpen(false); setSel(id); setF({ ...f, subject: "", description: "" });
            toast.success(`Ticket ${id} created`);
          }}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category"><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Ticket["category"] })}>{["HR", "IT", "Admin", "Finance"].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Priority"><select className="field" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Ticket["priority"] })}>{["Low", "Medium", "High"].map((c) => <option key={c}>{c}</option>)}</select></Field>
            </div>
            <Field label="Subject"><input className="field" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
            <Field label="Description"><textarea className="field h-28 py-2" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Button type="submit" className="w-full">Create ticket</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
