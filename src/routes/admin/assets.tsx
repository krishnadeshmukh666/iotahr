import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/hr/ui";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/assets")({
  head: () => seo("Assets", "Assign company equipment to employees and track returns."),
  component: AssetsPage,
});

function AssetsPage() {
  const { data: emps = [] } = useQuery({
    queryKey: ["admin-emp-list"],
    queryFn: async () => (await supabase.from("employees").select("id, user_id, full_name, employee_code").order("full_name")).data ?? [],
  });
  const label = (e: any) => `${e.full_name} (${e.employee_code})`;
  return (
    <>
      <PageHeader title="Assets" subtitle="Laptops, ID cards, uniforms and accessories" />
      <ItemEditor kind="assets" title="Assigned assets"
        blank={() => ({ id: `AS-${Date.now().toString().slice(-5)}`, category: "Laptop", condition: "Good", returnStatus: "In Use", assignedOn: new Date().toISOString().slice(0, 10) })}
        fields={[
          { key: "employee", label: "Assigned to", type: "select", options: emps.map(label) },
          { key: "name", label: "Item name" },
          { key: "category", label: "Category", type: "select", options: ["Laptop", "Security", "Uniform", "Accessory"] },
          { key: "serial", label: "Serial number" },
          { key: "assignedOn", label: "Assigned on", type: "date" },
          { key: "condition", label: "Condition", type: "select", options: ["New", "Good", "Fair", "Damaged"] },
          { key: "returnStatus", label: "Status", type: "select", options: ["In Use", "Return Requested", "Returned"] },
        ]}
        toRow={async (d) => {
          const e = emps.find((x) => label(x) === d.employee);
          if (!e) { toast.error("Pick an employee"); return null; }
          if (!e.user_id) toast.warning("This employee has no sign-in account yet, so they won't see it until invited.");
          return { user_id: e.user_id, data: { ...d, empId: e.employee_code } };
        }}
        columns={[
          { label: "Employee", render: (d) => d.employee },
          { label: "Item", render: (d) => <><p className="font-medium">{d.name}</p><p className="font-mono text-xs text-muted-foreground">{d.serial}</p></> },
          { label: "Category", render: (d) => d.category },
          { label: "Assigned", render: (d) => fmtDate(d.assignedOn) },
          { label: "Status", render: (d) => <StatusBadge status={d.returnStatus} /> },
        ]} />
    </>
  );
}
