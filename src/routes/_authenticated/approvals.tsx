import { createFileRoute } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, Empty, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { StaffOnly } from "@/components/hr/StaffOnly";
import { employees, type Status } from "@/lib/data";
import { displayLeaveType } from "@/lib/menstrual";
import { fmtDate, fmtTime12, inr } from "@/lib/format";
import { useLeaves, useRegs, useReimb, useSeparations } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => seo("Approvals", "HR and Admin approval queue for leave, regularization, reimbursements and separations."),
  component: () => <StaffOnly><Page /></StaffOnly>,
});

const name = (id: string) => employees.find((e) => e.id === id)?.name ?? id;

function Actions({ onDecide, approveLabel = "Approve" }: { onDecide: (s: Status) => void; approveLabel?: string }) {
  return (
    <div className="flex gap-1">
      <Button size="sm" onClick={() => onDecide(approveLabel === "Pay" ? "Paid" : "Approved")}><Check className="mr-1 h-4 w-4" />{approveLabel}</Button>
      <Button size="sm" variant="outline" onClick={() => onDecide("Rejected")}><X className="h-4 w-4" /></Button>
    </div>
  );
}

function Page() {
  const [leaves, setLeaves] = useLeaves();
  const [regs, setRegs] = useRegs();
  const [reimb, setReimb] = useReimb();
  const [seps, setSeps] = useSeparations();
  const decide = <T extends { id: string; status: Status }>(set: (f: (l: T[]) => T[]) => void, id: string, s: Status) => {
    set((l) => l.map((x) => (x.id === id ? { ...x, status: s } : x)));
    toast.success(`${id} ${s.toLowerCase()}`);
  };
  const pl = leaves.filter((l) => l.status === "Pending"), pr = regs.filter((r) => r.status === "Pending"), pb = reimb.filter((r) => r.status === "Pending" || r.status === "Approved"), ps = seps.filter((s) => s.status === "Pending");
  return (
    <>
      <PageHeader title="Approvals" subtitle={`${pl.length + pr.length + pb.length + ps.length} items awaiting action`} />
      <Panel>
        <Tabs defaultValue="leave">
          <TabsList className="mb-4 flex-wrap">
            <TabsTrigger value="leave">Leave ({pl.length})</TabsTrigger>
            <TabsTrigger value="reg">Regularization ({pr.length})</TabsTrigger>
            <TabsTrigger value="reimb">Reimbursement ({pb.length})</TabsTrigger>
            <TabsTrigger value="sep">Separation ({ps.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="leave">{pl.length === 0 ? <Empty text="No pending leave." /> : (
            <DataTable head={["Employee", "Type", "Dates", "Days", "Reason", ""]}>
              {pl.map((l) => <tr key={l.id}><td className="font-medium">{name(l.empId)}</td><td>{displayLeaveType(l.type, user.role !== "Employee")}</td><td className="whitespace-nowrap">{fmtDate(l.from)} – {fmtDate(l.to)}</td><td>{l.days}</td><td className="max-w-48 truncate">{l.reason}</td><td><Actions onDecide={(s) => decide(setLeaves, l.id, s)} /></td></tr>)}
            </DataTable>)}
          </TabsContent>
          <TabsContent value="reg">{pr.length === 0 ? <Empty text="No pending regularizations." /> : (
            <DataTable head={["Employee", "Date", "In", "Out", "Reason", ""]}>
              {pr.map((r) => <tr key={r.id}><td className="font-medium">{name(r.empId)}</td><td>{fmtDate(r.date)}</td><td>{fmtTime12(r.inTime)}</td><td>{fmtTime12(r.outTime)}</td><td className="max-w-48 truncate">{r.reason}</td><td><Actions onDecide={(s) => decide(setRegs, r.id, s)} /></td></tr>)}
            </DataTable>)}
          </TabsContent>
          <TabsContent value="reimb">{pb.length === 0 ? <Empty text="No pending claims." /> : (
            <DataTable head={["Employee", "Category", "Amount", "Receipt", "Status", ""]}>
              {pb.map((r) => <tr key={r.id}><td className="font-medium">{name(r.empId)}</td><td>{r.category}</td><td className="font-semibold">{inr(r.amount)}</td><td className="text-xs">{r.receipt}</td><td><StatusBadge status={r.status} /></td><td><Actions approveLabel={r.status === "Approved" ? "Pay" : "Approve"} onDecide={(s) => decide(setReimb, r.id, s)} /></td></tr>)}
            </DataTable>)}
          </TabsContent>
          <TabsContent value="sep">{ps.length === 0 ? <Empty text="No pending resignations." /> : (
            <DataTable head={["Employee", "Reason", "Submitted", "Last working day", ""]}>
              {ps.map((s) => <tr key={s.id}><td className="font-medium">{name(s.empId)}</td><td>{s.reason}</td><td>{fmtDate(s.resignationDate)}</td><td>{fmtDate(s.lastWorkingDay)}</td><td><Actions onDecide={(st) => decide(setSeps, s.id, st)} /></td></tr>)}
            </DataTable>)}
          </TabsContent>
        </Tabs>
      </Panel>
    </>
  );
}
