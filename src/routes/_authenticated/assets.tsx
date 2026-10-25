import { createFileRoute } from "@tanstack/react-router";
import { Laptop, IdCard, Shirt, Headphones } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader, StatusBadge, useUser } from "@/components/hr/ui";
import { fmtDate } from "@/lib/format";
import { useAssets } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/assets")({
  head: () => seo("My Assets", "Company equipment assigned to you and its return status."),
  component: Page,
});

const icon = { Laptop, Security: IdCard, Uniform: Shirt, Accessory: Headphones } as Record<string, typeof Laptop>;

function Page() {
  const user = useUser();
  const [assets, setAssets] = useAssets();
  const mine = assets.filter((a) => a.empId === user.id);
  return (
    <>
      <PageHeader title="My Assets" subtitle={`${mine.length} item(s) assigned`} />
      {mine.length === 0 ? <Empty text="No company assets are assigned to you." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map((a) => {
            const I = icon[a.category] ?? Laptop;
            return (
              <div key={a.id} className="rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-start justify-between"><span className="rounded-xl bg-primary/12 p-3 text-primary"><I className="h-6 w-6" /></span><StatusBadge status={a.returnStatus} /></div>
                <h3 className="mt-4 font-semibold">{a.name}</h3>
                <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
                  <dt className="text-muted-foreground">Asset ID</dt><dd className="font-mono text-xs">{a.id}</dd>
                  <dt className="text-muted-foreground">Serial</dt><dd className="font-mono text-xs">{a.serial}</dd>
                  <dt className="text-muted-foreground">Category</dt><dd>{a.category}</dd>
                  <dt className="text-muted-foreground">Assigned</dt><dd>{fmtDate(a.assignedOn)}</dd>
                  <dt className="text-muted-foreground">Condition</dt><dd>{a.condition}</dd>
                </dl>
                {a.returnStatus === "In Use" && <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => { setAssets((l) => l.map((x) => (x.id === a.id ? { ...x, returnStatus: "Return Requested" } : x))); toast.success("Return request raised with Admin"); }}>Request return</Button>}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
