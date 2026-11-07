import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/hr/ui";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { holidays } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/holidays")({
  head: () => seo("Holidays", "Manage the company holiday calendar employees see."),
  component: () => (
    <>
      <PageHeader title="Holidays" subtitle="This list is shown on the employee Holidays page" />
      <ItemEditor kind="holidays" title="Holiday calendar" defaults={holidays}
        blank={() => ({ date: "", name: "", type: "National" })}
        fields={[{ key: "date", label: "Date", type: "date" }, { key: "name", label: "Holiday name" }, { key: "type", label: "Type", type: "select", options: ["National", "Festival", "Regional", "Optional"] }]}
        columns={[{ label: "Date", render: (d) => fmtDate(d.date) }, { label: "Holiday", render: (d) => d.name }, { label: "Type", render: (d) => d.type }]} />
    </>
  ),
});
