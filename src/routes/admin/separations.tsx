import { createFileRoute } from "@tanstack/react-router";
import { RequestQueue } from "@/components/admin/RequestQueue";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/separations")({
  head: () => seo("Separations", "Review resignations and confirm last working days."),
  component: () => (
    <RequestQueue kind="separations" title="Separations" statuses={["Pending", "Approved", "Rejected", "Withdrawn"]}
      columns={[
        { label: "Reason", render: (d) => d.reason },
        { label: "Resigned on", render: (d) => fmtDate(d.resignationDate) },
        { label: "Last working day", render: (d) => fmtDate(d.lastWorkingDay) },
      ]}
      details={(d) => <p>{d.comments}</p>} />
  ),
});
