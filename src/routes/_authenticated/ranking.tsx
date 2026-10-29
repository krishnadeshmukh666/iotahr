import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trophy, Info } from "lucide-react";
import { Avatar, DataTable, PageHeader, Panel, useUser } from "@/components/hr/ui";
import { attendanceHistory, departments, employees } from "@/lib/data";
import { rankingScore } from "@/lib/hr";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/ranking")({
  head: () => seo("Ranking", "Employee leaderboard based on transparent attendance and punctuality criteria."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [dept, setDept] = useState("All");
  const ranked = useMemo(() => employees.map((e) => ({ e, ...rankingScore(attendanceHistory(e.id, 30)) })).sort((a, b) => b.score - a.score), []);
  const list = ranked.filter((r) => dept === "All" || r.e.department === dept);
  const medal = ["bg-warning text-warning-foreground", "bg-muted-foreground text-primary-foreground", "bg-chart-5 text-primary-foreground"];
  return (
    <>
      <PageHeader title="Ranking" subtitle="Last 30 days · updated daily" actions={<select className="field w-48" value={dept} onChange={(e) => setDept(e.target.value)}><option>All</option>{departments.map((d) => <option key={d}>{d}</option>)}</select>} />
      <Panel className="mb-6">
        <p className="flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><b className="text-foreground">How the score works:</b> 50% attendance rate (days present ÷ working days) + 30% punctuality (check-ins by 11:00 AM, so the 9-hour shift still fits before 08:00 PM) + 20% average hours against the 9-hour shift. Weekends and holidays are excluded.</span></p>
      </Panel>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {list.slice(0, 3).map((r, i) => (
          <div key={r.e.id} className={cn("rounded-xl border bg-card p-5 text-center shadow-card", i === 0 && "border-primary")}>
            <span className={cn("mx-auto mb-3 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold", medal[i])}>{i + 1}</span>
            <div className="flex justify-center"><Avatar emp={r.e} size="lg" /></div>
            <p className="mt-3 font-semibold">{r.e.name}</p><p className="text-xs text-muted-foreground">{r.e.designation}</p>
            <p className="mt-2 flex items-center justify-center gap-1 font-display text-2xl font-semibold text-primary"><Trophy className="h-5 w-5" />{r.score}</p>
          </div>
        ))}
      </div>
      <Panel title="Leaderboard">
        <DataTable head={["Rank", "Employee", "Department", "Attendance", "Punctuality", "Avg hours", "Score"]}>
          {list.map((r, i) => (
            <tr key={r.e.id} className={cn(r.e.id === user.id && "bg-accent")}>
              <td className="font-semibold">#{i + 1}</td>
              <td><div className="flex items-center gap-2"><Avatar emp={r.e} size="sm" /><span className="font-medium">{r.e.name}{r.e.id === user.id && " (you)"}</span></div></td>
              <td>{r.e.department}</td><td>{(r.attendance * 100).toFixed(0)}%</td><td>{(r.punctuality * 100).toFixed(0)}%</td><td>{r.avgHours.toFixed(1)}h</td><td className="font-semibold text-primary">{r.score}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}
