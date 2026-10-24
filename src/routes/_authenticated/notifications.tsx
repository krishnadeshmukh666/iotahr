import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Megaphone, BellRing, CheckCircle2, AlertTriangle, CheckCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader, Panel } from "@/components/hr/ui";
import { useNotices } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => seo("Notifications", "HR announcements, reminders and approval updates."),
  component: Page,
});

const icons = { Announcement: Megaphone, Reminder: BellRing, Approval: CheckCircle2, Alert: AlertTriangle };
const filters = ["All", "Unread", "Announcement", "Reminder", "Approval", "Alert"] as const;

function Page() {
  const [list, setList] = useNotices();
  const [f, setF] = useState<(typeof filters)[number]>("All");
  const shown = list.filter((n) => f === "All" || (f === "Unread" ? !n.read : n.kind === f));
  return (
    <>
      <PageHeader title="Notifications" subtitle={`${list.filter((n) => !n.read).length} unread`}
        actions={<Button variant="outline" onClick={() => { setList((l) => l.map((n) => ({ ...n, read: true }))); toast.success("All marked as read"); }}><CheckCheck className="mr-2 h-4 w-4" />Mark all read</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((x) => (
          <button key={x} onClick={() => setF(x)} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition", f === x ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>{x}</button>
        ))}
      </div>
      <Panel>
        {shown.length === 0 ? <Empty text="You're all caught up." /> : (
          <ul className="divide-y">
            {shown.map((n) => {
              const I = icons[n.kind];
              return (
                <li key={n.id} className={cn("flex gap-4 py-4", !n.read && "")}>
                  <span className={cn("h-fit rounded-lg p-2", n.read ? "bg-muted text-muted-foreground" : "bg-primary/12 text-primary")}><I className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("text-sm", n.read ? "font-medium" : "font-semibold")}>{n.title}</p>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                      <span className="text-xs text-muted-foreground">{n.kind} · {fmtDateTime(n.at)}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setList((l) => l.map((x) => (x.id === n.id ? { ...x, read: !x.read } : x)))}>{n.read ? "Mark unread" : "Mark read"}</Button>
                    <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => setList((l) => l.filter((x) => x.id !== n.id))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
