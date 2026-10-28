import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/requests")({
  head: () => seo("HR requests", "Manage employee certificates, letters and queries."),
  component: RequestsPage,
});

const badge = (s: string) => s === "resolved" ? "Resolved" : s === "rejected" ? "Rejected" : s === "in_progress" ? "In Progress" : "Open";

function RequestsPage() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<any | null>(null);
  const [status, setStatus] = useState("in_progress");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-hr-requests"],
    queryFn: async () => (await supabase.from("hr_requests").select("*, employees(full_name, employee_code)").order("created_at", { ascending: false })).data ?? [],
  });

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("hr_requests").update({ status, resolution_comment: comment || null }).eq("id", edit.id);
    setBusy(false);
    if (error) return toast.error("Could not update the request");
    await logAuditEvent({ data: { action: `hr_request_${status}`, entity: "hr_requests", entityId: edit.id } });
    toast.success("Request updated");
    setEdit(null);
    setComment("");
    qc.invalidateQueries({ queryKey: ["admin-hr-requests"] });
  };

  return (
    <>
      <PageHeader title="HR Requests" subtitle={`${rows.filter((r: any) => r.status === "open").length} open requests`} />
      <Panel>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <Empty text="No HR requests yet." /> : (
          <DataTable head={["Employee", "Type", "Subject", "Submitted", "Status", ""]}>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td><p className="font-medium">{r.employees?.full_name}</p><p className="font-mono text-xs text-muted-foreground">{r.employees?.employee_code}</p></td>
                <td>{r.request_type}</td>
                <td className="max-w-56 truncate">{r.subject}</td>
                <td className="whitespace-nowrap">{fmtDate(r.created_at)}</td>
                <td><StatusBadge status={badge(r.status)} /></td>
                <td><Button size="sm" variant="outline" onClick={() => { setEdit(r); setStatus(r.status); setComment(r.resolution_comment ?? ""); }}>Update</Button></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>

      <Dialog open={!!edit} onOpenChange={() => setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.subject}</DialogTitle><DialogDescription>{edit?.employees?.full_name} · {edit?.request_type}</DialogDescription></DialogHeader>
          {edit?.details && <p className="rounded-lg bg-muted/60 p-3 text-sm">{edit.details}</p>}
          <Field label="Status">
            <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option>
            </select>
          </Field>
          <Field label="Comment"><textarea className="field min-h-20" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
          <Button className="w-full" onClick={save} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
