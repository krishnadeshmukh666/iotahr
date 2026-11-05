import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Megaphone, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, Empty, Field, PageHeader, Panel } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/announcements")({
  head: () => seo("Announcements & policies", "Post company notices and upload policy documents."),
  component: AnnouncementsPage,
});

function AnnouncementsPage() {
  const qc = useQueryClient();
  const [postOpen, setPostOpen] = useState(false);
  const [remove, setRemove] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => (await supabase.from("announcements").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const { data: policies = [] } = useQuery({
    queryKey: ["admin-policies"],
    queryFn: async () => (await supabase.from("policy_documents").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  const post = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("announcements").insert({ title: String(f.get("title")), body: String(f.get("body")) });
    setBusy(false);
    if (error) return toast.error("Could not post the announcement");
    await logAuditEvent({ data: { action: "post_announcement", entity: "announcements", metadata: { title: String(f.get("title")) } } });
    toast.success("Announcement posted");
    setPostOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-announcements"] });
  };

  const uploadPolicy = async (file: File) => {
    setBusy(true);
    const path = `${Date.now()}-${file.name.replace(/[^A-Za-z0-9._-]/g, "_")}`;
    const { error: upErr } = await supabase.storage.from("policies").upload(path, file);
    if (upErr) { setBusy(false); return toast.error("Upload failed"); }
    const { error } = await supabase.from("policy_documents").insert({ title: file.name, file_path: path });
    setBusy(false);
    if (error) return toast.error("Could not register the document");
    await logAuditEvent({ data: { action: "upload_policy", entity: "policy_documents", metadata: { title: file.name } } });
    toast.success("Policy uploaded");
    qc.invalidateQueries({ queryKey: ["admin-policies"] });
  };

  const downloadPolicy = async (p: any) => {
    // Download with a live permission check instead of issuing a reusable signed link.
    const { data, error } = await supabase.storage.from("policies").download(p.file_path);
    if (error || !data) return toast.error("Could not download this file");
    const url = URL.createObjectURL(data);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const confirmRemove = async () => {
    setBusy(true);
    const { error } = await supabase.from("announcements").delete().eq("id", remove.id);
    setBusy(false);
    if (error) return toast.error("Could not delete");
    await logAuditEvent({ data: { action: "delete_announcement", entity: "announcements", entityId: remove.id } });
    toast.success("Announcement deleted");
    setRemove(null);
    qc.invalidateQueries({ queryKey: ["admin-announcements"] });
  };

  return (
    <>
      <PageHeader title="Announcements & Policies" subtitle="Company notices and policy documents"
        actions={<>
          <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadPolicy(f); e.target.value = ""; }} />
          <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}><Upload className="mr-2 h-4 w-4" />Upload policy</Button>
          <Button onClick={() => setPostOpen(true)}><Megaphone className="mr-2 h-4 w-4" />New announcement</Button>
        </>} />
      <Panel>
        <Tabs defaultValue="announcements">
          <TabsList className="mb-4">
            <TabsTrigger value="announcements">Announcements ({announcements.length})</TabsTrigger>
            <TabsTrigger value="policies">Policy documents ({policies.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="announcements">
            {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : announcements.length === 0 ? <Empty text="No announcements yet." /> : (
              <ul className="divide-y">
                {announcements.map((a: any) => (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-4">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{fmtDate(a.created_at)}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setRemove(a)}><Trash2 className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="policies">
            {policies.length === 0 ? <Empty text="No policy documents uploaded yet." /> : (
              <DataTable head={["Title", "Uploaded", ""]}>
                {policies.map((p: any) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.title}</td>
                    <td>{fmtDate(p.created_at)}</td>
                    <td><Button size="sm" variant="outline" onClick={() => downloadPolicy(p)}><Download className="mr-1 h-4 w-4" />Download</Button></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </TabsContent>
        </Tabs>
      </Panel>

      <Dialog open={postOpen} onOpenChange={setPostOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New announcement</DialogTitle><DialogDescription>Visible to all signed-in staff.</DialogDescription></DialogHeader>
          <form onSubmit={post} className="space-y-4">
            <Field label="Title"><input name="title" className="field" required maxLength={140} /></Field>
            <Field label="Message"><textarea name="body" className="field min-h-28" required maxLength={2000} /></Field>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Post</Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!remove} onOpenChange={() => setRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this announcement?</AlertDialogTitle>
            <AlertDialogDescription>"{remove?.title}" will be removed for everyone. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} disabled={busy}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
