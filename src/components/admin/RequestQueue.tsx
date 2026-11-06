import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import type { DbKind } from "@/lib/store";

export type ItemRow = { id: string; created_at: string; status: string | null; data: any; employees: { full_name: string; employee_code: string } | null };

export function useItems(kind: DbKind) {
  return useQuery({
    queryKey: ["admin-items", kind],
    queryFn: async () => ((await supabase.from("hr_items").select("id, created_at, status, data, employees(full_name, employee_code)").eq("kind", kind).order("created_at", { ascending: false })).data ?? []) as unknown as ItemRow[],
  });
}

interface Props {
  kind: DbKind;
  title: string;
  subtitle?: string;
  columns: { label: string; render: (d: any) => ReactNode }[];
  statuses?: string[];
  statusKey?: string;
  details?: (d: any) => ReactNode;
  allowReply?: boolean;
}

/** Shared HR/Admin queue for employee-submitted requests: review, change status, add a note. */
export function RequestQueue({ kind, title, subtitle, columns, statuses, statusKey = "status", details, allowReply }: Props) {
  const qc = useQueryClient();
  const { data: rows = [], isLoading } = useItems(kind);
  const [edit, setEdit] = useState<ItemRow | null>(null);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("All");
  const list = rows.filter((r) => filter === "All" || r.status === filter);

  const open = (r: ItemRow) => { setEdit(r); setStatus(r.data[statusKey] ?? ""); setNote(""); };
  const save = async () => {
    if (!edit) return;
    setBusy(true);
    const d = { ...edit.data };
    if (statuses) d[statusKey] = status;
    if (note.trim()) {
      if (allowReply) d.replies = [...(d.replies ?? []), { by: "HR / Admin", text: note.trim(), at: new Date().toISOString() }];
      else d.adminComment = note.trim();
    }
    const { error } = await supabase.from("hr_items").update({ data: d }).eq("id", edit.id);
    setBusy(false);
    if (error) return toast.error("Could not save the change");
    await logAuditEvent({ data: { action: `${kind}_updated`, entity: "hr_items", entityId: edit.id, metadata: { status } } }).catch(() => {});
    toast.success("Saved");
    setEdit(null);
    qc.invalidateQueries({ queryKey: ["admin-items", kind] });
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle ?? `${rows.length} total`} />
      <Panel action={statuses && <select className="field w-44" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>}>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : list.length === 0 ? <Empty text="Nothing here yet." /> : (
          <DataTable head={["Employee", ...columns.map((c) => c.label), "Submitted", ...(statuses ? ["Status"] : []), ""]}>
            {list.map((r) => (
              <tr key={r.id}>
                <td><p className="font-medium">{r.employees?.full_name ?? "—"}</p><p className="font-mono text-xs text-muted-foreground">{r.employees?.employee_code ?? r.data.empId}</p></td>
                {columns.map((c) => <td key={c.label}>{c.render(r.data)}</td>)}
                <td className="whitespace-nowrap">{fmtDate(r.created_at)}</td>
                {statuses && <td><StatusBadge status={r.data[statusKey] ?? "—"} /></td>}
                <td><Button size="sm" variant="outline" onClick={() => open(r)}>Review</Button></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{edit?.employees?.full_name ?? edit?.data.empId}</DialogDescription></DialogHeader>
          {edit && details && <div className="space-y-2 rounded-lg bg-muted/60 p-3 text-sm">{details(edit.data)}</div>}
          {edit?.data.adminComment && <p className="text-xs text-muted-foreground">Previous note: {edit.data.adminComment}</p>}
          {statuses && <Field label="Status"><select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></Field>}
          <Field label={allowReply ? "Reply to employee" : "Note (optional)"}><textarea className="field min-h-20 py-2" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <Button className="w-full" onClick={save} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
