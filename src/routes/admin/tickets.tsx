import { createFileRoute } from "@tanstack/react-router";
import { RequestQueue } from "@/components/admin/RequestQueue";
import { fmtDateTime } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/tickets")({
  head: () => seo("Tickets", "Reply to and resolve employee HR, IT, Admin and Finance tickets."),
  component: () => (
    <RequestQueue kind="tickets" title="Tickets" allowReply statuses={["Open", "In Progress", "Resolved", "Closed"]}
      columns={[
        { label: "Category", render: (d) => d.category },
        { label: "Subject", render: (d) => <span className="block max-w-56 truncate">{d.subject}</span> },
        { label: "Priority", render: (d) => d.priority },
      ]}
      details={(d) => <>
        <p className="font-medium">{d.subject}</p><p>{d.description}</p>
        {(d.replies ?? []).map((r: any, i: number) => <p key={i} className="border-t pt-2 text-xs"><b>{r.by}</b> · {fmtDateTime(r.at)}<br />{r.text}</p>)}
      </>} />
  ),
});
