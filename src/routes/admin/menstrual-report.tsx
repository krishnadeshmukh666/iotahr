import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { DataTable, Empty, PageHeader, Panel } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/menstrual-report")({
  head: () => seo("Menstrual leave usage", "HR-only monthly usage of menstrual leave per employee."),
  component: ReportPage,
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** A weekday used this many times in the year is flagged as a repeated pattern. */
const REPEAT_FLAG = 3;

type Row = { employee_id: string; full_name: string; employee_code: string; leave_date: string; status: string; overridden: boolean };

function ReportPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["ml-usage", year],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("menstrual_leave_usage", { _year: year });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const rows = useMemo(() => {
    const by = new Map<string, { name: string; code: string; months: number[]; weekdays: number[]; overrides: number }>();
    for (const r of data) {
      const e = by.get(r.employee_id) ?? { name: r.full_name, code: r.employee_code, months: Array(12).fill(0), weekdays: Array(7).fill(0), overrides: 0 };
      const d = new Date(r.leave_date + "T00:00:00Z");
      e.months[d.getUTCMonth()]++;
      e.weekdays[d.getUTCDay()]++;
      if (r.overridden) e.overrides++;
      by.set(r.employee_id, e);
    }
    return [...by.values()].map((e) => {
      const max = Math.max(...e.weekdays);
      return { ...e, total: e.months.reduce((a, b) => a + b, 0), flagDay: max >= REPEAT_FLAG ? WEEKDAYS[e.weekdays.indexOf(max)] : null, flagCount: max };
    });
  }, [data]);

  return (
    <>
      <PageHeader title="Menstrual leave usage" subtitle="Confidential — visible to HR and Super Admin only"
        actions={<select className="field w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[0, 1, 2].map((i) => { const y = new Date().getFullYear() - i; return <option key={y} value={y}>{y}</option>; })}</select>} />
      <Panel>
        {error ? <Empty text="You don't have access to this report." /> : isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <Empty text="No menstrual leave taken this year." /> : (
          <DataTable head={["Employee", ...MONTHS, "Total", "Overrides", "Pattern"]}>
            {rows.map((r) => (
              <tr key={r.code}>
                <td><p className="font-medium">{r.name}</p><p className="font-mono text-xs text-muted-foreground">{r.code}</p></td>
                {r.months.map((m, i) => <td key={i} className="text-center">{m || "·"}</td>)}
                <td className="font-semibold">{r.total}</td>
                <td>{r.overrides}</td>
                <td>{r.flagDay ? <span className="inline-flex items-center gap-1 rounded-full bg-warning/25 px-2 py-0.5 text-xs font-medium text-warning-foreground"><AlertTriangle className="h-3 w-3" />{r.flagCount}× on {r.flagDay}</span> : <span className="text-xs text-muted-foreground">—</span>}</td>
              </tr>
            ))}
          </DataTable>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Flag: {REPEAT_FLAG} or more claims on the same weekday in the year. Last updated {fmtDate(new Date().toISOString().slice(0, 10))}.</p>
      </Panel>
    </>
  );
}
