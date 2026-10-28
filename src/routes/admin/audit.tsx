import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { DataTable, Empty, PageHeader, Panel } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/audit")({
  head: () => seo("Audit log", "Read-only record of who did what and when."),
  component: AuditPage,
});

function AuditPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: async () => {
      const res = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(500);
      if (res.error) throw res.error;
      return res.data ?? [];
    },
  });

  const list = (data ?? []).filter((r: any) =>
    [r.action, r.entity, r.entity_id].join(" ").toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Audit Log" subtitle="Read-only · newest first" />
      <Panel>
        <div className="relative mb-4 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="field pl-9" placeholder="Search action or entity…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> :
          error ? <Empty text="Audit log is visible to Super Admins only." /> :
          list.length === 0 ? <Empty text="No audit entries yet." /> : (
          <DataTable head={["When", "Action", "Entity", "Entity ID", "Actor"]}>
            {list.map((r: any) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{new Date(r.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="font-medium capitalize">{r.action.replaceAll("_", " ")}</td>
                <td>{r.entity}</td>
                <td className="max-w-40 truncate font-mono text-xs">{r.entity_id ?? "—"}</td>
                <td className="max-w-40 truncate font-mono text-xs">{r.actor_id ?? "system"}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </>
  );
}
