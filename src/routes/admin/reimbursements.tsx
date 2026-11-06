import { createFileRoute } from "@tanstack/react-router";
import { RequestQueue } from "@/components/admin/RequestQueue";
import { fmtDate, inr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/reimbursements")({
  head: () => seo("Reimbursements", "Approve, reject and mark employee expense claims as paid."),
  component: () => (
    <RequestQueue kind="reimb" title="Reimbursements" statuses={["Pending", "Approved", "Rejected", "Paid"]}
      columns={[
        { label: "Category", render: (d) => d.category },
        { label: "Amount", render: (d) => <b>{inr(d.amount)}</b> },
        { label: "Expense date", render: (d) => fmtDate(d.date) },
      ]}
      details={(d) => <><p><b>Description:</b> {d.description}</p><p><b>Receipt:</b> {d.receipt || "—"}</p></>} />
  ),
});
