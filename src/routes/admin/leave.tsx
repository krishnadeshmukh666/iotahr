import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/leave")({
  head: () => seo("Leave management", "Leave types, balances and approvals."),
  component: LeavePage,
});

const badge = (s: string) => s === "approved" ? "Approved" : s === "rejected" ? "Rejected" : "Pending";

function LeavePage() {
  const qc = useQueryClient();
  const [typeOpen, setTypeOpen] = useState(false);
  const [decide, setDecide] = useState<{ row: any; status: "approved" | "rejected" } | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["admin-leave-requests"],
    queryFn: async () => (await supabase.from("leave_requests").select("*, employees(full_name, employee_code), leave_types(name)").order("created_at", { ascending: false })).data ?? [],
  });
  const { data: types = [] } = useQuery({
    queryKey: ["admin-leave-types"],
    queryFn: async () => (await supabase.from("leave_types").select("*").order("name")).data ?? [],
  });

  const addType = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("leave_types").insert({ name: String(f.get("name")), annual_quota: Number(f.get("quota")) });
    setBusy(false);
    if (error) return toast.error("Could not add leave type");
    await logAuditEvent({ data: { action: "add_leave_type", entity: "leave_types", metadata: { name: String(f.get("name")) } } });
    toast.success("Leave type added");
    setTypeOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-leave-types"] });
  };

  const confirmDecision = async () => {
    if (!decide) return;
    setBusy(true);
    const { error } = await supabase.from("leave_requests").update({ status: decide.status, approver_comment: comment || null }).eq("id", decide.row.id);
    setBusy(false);
    if (error) return toast.error("Could not update the request — you may not have permission for this employee.");
    await logAuditEvent({ data: { action: `leave_${decide.status}`, entity: "leave_requests", entityId: decide.row.id, metadata: { comment } } });
    toast.success(`Leave ${decide.status}`);
    setDecide(null);
    setComment("");
    qc.invalidateQueries({ queryKey: ["admin-leave-requests"] });
  };

  const pending = requests.filter((r: any) => r.status === "pending");

  return (
    <>
      <PageHeader title="Leave" subtitle={`${pending.length} requests awaiting a decision`}
        actions={<Button onClick={() => setTypeOpen(true)}><Plus className="mr-2 h-4 w-4" />Add leave type</Button>} />
      <Panel>
        <Tabs defaultValue="pending">
          <TabsList className="mb-4">
            <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
            <TabsTrigger value="all">All requests ({requests.length})</TabsTrigger>
            <TabsTrigger value="types">Leave types ({types.length})</TabsTrigger>
          </TabsList>
          {(["pending", "all"] as const).map((tab) => (
            <TabsContent key={tab} value={tab}>
              {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (tab === "pending" ? pending : requests).length === 0 ? <Empty text="No leave requests." /> : (
                <DataTable head={["Employee", "Type", "Dates", "Days", "Reason", "Status", ""]}>
                  {(tab === "pending" ? pending : requests).map((r: any) => (
                    <tr key={r.id}>
                      <td><p className="font-medium">{r.employees?.full_name}</p><p className="font-mono text-xs text-muted-foreground">{r.employees?.employee_code}</p></td>
                      <td>{r.leave_types?.name}</td>
                      <td className="whitespace-nowrap">{fmtDate(r.from_date)} – {fmtDate(r.to_date)}</td>
                      <td>{r.days}</td>
                      <td className="max-w-48 truncate">{r.reason}</td>
                      <td><StatusBadge status={badge(r.status)} /></td>
                      <td>{r.status === "pending" && (
                        <div className="flex gap-1">
                          <Button size="sm" onClick={() => setDecide({ row: r, status: "approved" })}><Check className="mr-1 h-4 w-4" />Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => setDecide({ row: r, status: "rejected" })}><X className="h-4 w-4" /></Button>
                        </div>
                      )}</td>
                    </tr>
                  ))}
                </DataTable>
              )}
            </TabsContent>
          ))}
          <TabsContent value="types">
            {types.length === 0 ? <Empty text="No leave types configured yet." /> : (
              <DataTable head={["Name", "Annual quota (days)"]}>
                {types.map((t: any) => <tr key={t.id}><td className="font-medium">{t.name}</td><td>{t.annual_quota}</td></tr>)}
              </DataTable>
            )}
          </TabsContent>
        </Tabs>
      </Panel>

      <Dialog open={typeOpen} onOpenChange={setTypeOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add leave type</DialogTitle><DialogDescription>e.g. Casual Leave, Sick Leave, Earned Leave.</DialogDescription></DialogHeader>
          <form onSubmit={addType} className="space-y-4">
            <Field label="Name"><input name="name" className="field" required /></Field>
            <Field label="Annual quota (days)"><input name="quota" type="number" min="0" step="0.5" className="field" required /></Field>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!decide} onOpenChange={() => setDecide(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{decide?.status === "approved" ? "Approve" : "Reject"} leave</DialogTitle><DialogDescription>{decide?.row.employees?.full_name} · {decide?.row.leave_types?.name}</DialogDescription></DialogHeader>
          <Field label="Comment (optional)"><textarea className="field min-h-20" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
          <Button className="w-full" onClick={confirmDecision} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm {decide?.status}</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
