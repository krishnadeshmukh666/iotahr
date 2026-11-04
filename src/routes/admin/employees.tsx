import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { inviteUser, setUserRole, logAuditEvent, type AdminRole } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/employees")({
  head: () => seo("Employee management", "Add, edit and deactivate employees."),
  component: EmployeesPage,
});

const ROLES: AdminRole[] = ["super_admin", "hr_admin", "payroll_admin", "manager", "employee"];

function EmployeesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editEmp, setEditEmp] = useState<any | null>(null);
  const [deactivate, setDeactivate] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["admin-employees"],
    queryFn: async () => (await supabase.from("employees").select("*").order("full_name")).data ?? [],
  });
  const { data: roleRows = [] } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => (await supabase.from("user_roles").select("user_id, role")).data ?? [],
  });

  const filtered = useMemo(() => employees.filter((e: any) =>
    [e.full_name, e.email, e.employee_code, e.department].join(" ").toLowerCase().includes(search.toLowerCase())), [employees, search]);

  const saveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("employees").update({
      full_name: String(f.get("full_name")), department: String(f.get("department")),
      designation: String(f.get("designation")), location: String(f.get("location")),
      gender: (String(f.get("gender") || "") || null) as any,
      menstrual_leave_eligible: f.get("gender") === "female" && f.get("ml_eligible") === "on",
    }).eq("id", editEmp.id);
    setBusy(false);
    if (error) return toast.error("Could not save changes");
    await logAuditEvent({ data: { action: "edit_employee", entity: "employees", entityId: editEmp.id } });
    toast.success("Employee updated");
    setEditEmp(null);
    qc.invalidateQueries({ queryKey: ["admin-employees"] });
  };

  const confirmDeactivate = async () => {
    setBusy(true);
    const next = deactivate.status === "active" ? "inactive" : "active";
    const { error } = await supabase.from("employees").update({ status: next }).eq("id", deactivate.id);
    setBusy(false);
    if (error) return toast.error("Could not update status");
    await logAuditEvent({ data: { action: next === "inactive" ? "deactivate_employee" : "reactivate_employee", entity: "employees", entityId: deactivate.id } });
    toast.success(`Employee ${next === "inactive" ? "deactivated" : "reactivated"}`);
    setDeactivate(null);
    qc.invalidateQueries({ queryKey: ["admin-employees"] });
  };

  const sendInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await inviteUser({ data: {
        email: String(f.get("email")), fullName: String(f.get("full_name")),
        role: String(f.get("role")) as AdminRole, employeeCode: String(f.get("employee_code")),
        department: String(f.get("department")), designation: String(f.get("designation")),
      } });
      toast.success("Invite sent — they'll set their password from the email link.");
      setInviteOpen(false);
      qc.invalidateQueries({ queryKey: ["admin-employees"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Invite failed");
    } finally {
      setBusy(false);
    }
  };

  const toggleRole = async (userId: string, role: AdminRole, has: boolean) => {
    try {
      await setUserRole({ data: { userId, role, action: has ? "remove" : "add" } });
      toast.success("Roles updated");
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not update role");
    }
  };

  return (
    <>
      <PageHeader title="Employees" subtitle={`${employees.filter((e: any) => e.status === "active").length} active · ${employees.length} total`}
        actions={<Button onClick={() => setInviteOpen(true)}><UserPlus className="mr-2 h-4 w-4" />Invite user</Button>} />
      <Panel>
        <div className="relative mb-4 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="field pl-9" placeholder="Search name, email, code, department…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : filtered.length === 0 ? <Empty text="No employees found." /> : (
          <DataTable head={["Code", "Name", "Department", "Designation", "Joined", "Status", ""]}>
            {filtered.map((e: any) => (
              <tr key={e.id}>
                <td className="font-mono text-xs">{e.employee_code}</td>
                <td><p className="font-medium">{e.full_name}</p><p className="text-xs text-muted-foreground">{e.email}</p></td>
                <td>{e.department}</td>
                <td>{e.designation}</td>
                <td className="whitespace-nowrap">{fmtDate(e.joining_date)}</td>
                <td><StatusBadge status={e.status === "active" ? "Present" : "Closed"} /></td>
                <td>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => setEditEmp(e)}>Edit</Button>
                    <Button size="sm" variant="outline" onClick={() => setDeactivate(e)}>{e.status === "active" ? "Deactivate" : "Reactivate"}</Button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Invite a user</DialogTitle><DialogDescription>They'll receive an email to set their password. Public sign-up is disabled.</DialogDescription></DialogHeader>
          <form onSubmit={sendInvite} className="space-y-4">
            <Field label="Full name"><input name="full_name" className="field" required minLength={2} /></Field>
            <Field label="Work email"><input name="email" type="email" className="field" required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Employee code"><input name="employee_code" className="field" required placeholder="IOTA001" /></Field>
              <Field label="Role">
                <select name="role" className="field" defaultValue="employee">{ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}</select>
              </Field>
              <Field label="Department"><input name="department" className="field" /></Field>
              <Field label="Designation"><input name="designation" className="field" /></Field>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send invite</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editEmp} onOpenChange={() => setEditEmp(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit {editEmp?.full_name}</DialogTitle><DialogDescription>Update details and manage roles.</DialogDescription></DialogHeader>
          {editEmp && (
            <form onSubmit={saveEdit} className="space-y-4">
              <Field label="Full name"><input name="full_name" className="field" defaultValue={editEmp.full_name} required /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Department"><input name="department" className="field" defaultValue={editEmp.department} /></Field>
                <Field label="Designation"><input name="designation" className="field" defaultValue={editEmp.designation} /></Field>
                <Field label="Location"><input name="location" className="field" defaultValue={editEmp.location} /></Field>
              </div>
              <Field label="Gender"><select name="gender" className="field" defaultValue={editEmp.gender ?? ""}><option value="">Not set</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ml_eligible" defaultChecked={!!editEmp.menstrual_leave_eligible} /> Eligible for Menstrual Leave (female employees only)</label>
              {editEmp.user_id && (
                <div>
                  <p className="mb-2 text-sm font-medium">Roles</p>
                  <div className="flex flex-wrap gap-2">
                    {ROLES.map((r) => {
                      const has = roleRows.some((x: any) => x.user_id === editEmp.user_id && x.role === r);
                      return (
                        <button key={r} type="button" onClick={() => toggleRole(editEmp.user_id, r, has)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${has ? "border-primary bg-primary/12 text-primary" : "text-muted-foreground hover:border-primary"}`}>
                          {r.replace("_", " ")}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Deactivate confirm */}
      <AlertDialog open={!!deactivate} onOpenChange={() => setDeactivate(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deactivate?.status === "active" ? "Deactivate" : "Reactivate"} {deactivate?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>{deactivate?.status === "active" ? "They will lose access to employee features. Their records are kept." : "They will regain access to employee features."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeactivate} disabled={busy}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
