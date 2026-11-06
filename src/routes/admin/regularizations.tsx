import { createFileRoute } from "@tanstack/react-router";
import { RequestQueue } from "@/components/admin/RequestQueue";
import { fmtDate, fmtTime12 } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/regularizations")({
  head: () => seo("Regularizations", "Approve or reject attendance correction requests."),
  component: () => (
    <RequestQueue kind="regs" title="Attendance Regularization" statuses={["Pending", "Approved", "Rejected"]}
      columns={[
        { label: "Date", render: (d) => fmtDate(d.date) },
        { label: "In", render: (d) => fmtTime12(d.inTime) },
        { label: "Out", render: (d) => fmtTime12(d.outTime) },
      ]}
      details={(d) => <p><b>Reason:</b> {d.reason}</p>} />
  ),
});
