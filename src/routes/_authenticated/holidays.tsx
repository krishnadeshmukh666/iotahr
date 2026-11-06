import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { DataTable, Empty, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { holidays as defaultHolidays, toISO, type Holiday } from "@/lib/data";
import { useDbItems } from "@/lib/store";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/holidays")({
  head: () => seo("Holidays", "Searchable Iota Diagnostic holiday calendar for 2026."),
  component: Page,
});

function Page() {
  const [raw] = useDbItems<Holiday>("holidays", defaultHolidays);
  const holidays = [...raw].sort((a, b) => a.date.localeCompare(b.date));
  const [q, setQ] = useState("");
  const [type, setType] = useState("All");
  const today = toISO(new Date());
  const list = holidays.filter((h) => h.name.toLowerCase().includes(q.toLowerCase()) && (type === "All" || h.type === type));
  const next = holidays.find((h) => h.date >= today);
  const months = Array.from({ length: 12 }, (_, m) => m);
  return (
    <>
      <PageHeader title="Holidays" subtitle={next ? `Next: ${next.name} on ${fmtDate(next.date)}` : "Holiday calendar"} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Search holidays" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select className="field sm:w-44" value={type} onChange={(e) => setType(e.target.value)}>{["All", "National", "Festival", "Regional", "Optional"].map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          {list.length === 0 ? <Empty text="No holidays match your search." /> : (
            <DataTable head={["Date", "Day", "Holiday", "Type", ""]}>
              {list.map((h) => (
                <tr key={h.date + h.name} className={cn(h.date < today && "text-muted-foreground")}>
                  <td className="font-medium">{fmtDate(h.date)}</td>
                  <td>{new Date(h.date).toLocaleDateString("en-IN", { weekday: "long" })}</td>
                  <td>{h.name}</td>
                  <td><StatusBadge status={h.type === "National" ? "Holiday" : h.type === "Optional" ? "Low" : "In Use"} /> <span className="ml-1 text-xs">{h.type}</span></td>
                  <td className="text-xs">{h.date < today ? "Past" : h === next ? "Up next" : ""}</td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
        <Panel title="2026 at a glance">
          <div className="grid grid-cols-3 gap-2">
            {months.map((m) => {
              const n = holidays.filter((h) => h.date.startsWith(`2026-${String(m + 1).padStart(2, "0")}`)).length;
              return (
                <div key={m} className={cn("rounded-lg border p-3 text-center", n && "border-primary/40 bg-accent")}>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{new Date(2026, m).toLocaleDateString("en-IN", { month: "short" })}</p>
                  <p className="font-display text-xl font-semibold">{n}</p>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </>
  );
}
