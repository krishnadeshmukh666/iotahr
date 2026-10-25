import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, DataTable, PageHeader, Panel, useUser } from "@/components/hr/ui";
import { StaffOnly } from "@/components/hr/StaffOnly";
import { departments, employees } from "@/lib/data";
import { downloadCSV, fmtDate, inr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/employees")({
  head: () => seo("Employees", "Employee directory for HR and Admin."),
  component: () => <StaffOnly><Page /></StaffOnly>,
});

function Page() {
  const user = useUser();
  const isAdmin = user.role === "Admin";
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const list = employees.filter((e) => (dept === "All" || e.department === dept) && (e.name + e.id + e.designation).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Employees" subtitle={`${list.length} of ${employees.length}${isAdmin ? " · salary visible to Admin only" : ""}`}
        actions={<Button variant="outline" onClick={() => downloadCSV("employees.csv", [["ID", "Name", "Email", "Role", "Designation", "Department", "Location", "Joined"], ...list.map((e) => [e.id, e.name, e.email, e.role, e.designation, e.department, e.location, fmtDate(e.joined)])])}><Download className="mr-2 h-4 w-4" />Export CSV</Button>} />
      <Panel>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Search name, ID, designation" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="field sm:w-48" value={dept} onChange={(e) => setDept(e.target.value)}><option>All</option>{departments.map((d) => <option key={d}>{d}</option>)}</select>
        </div>
        <DataTable head={["Employee", "Role", "Department", "Location", "Joined", ...(isAdmin ? ["Monthly CTC"] : [])]}>
          {list.map((e) => (
            <tr key={e.id}>
              <td><div className="flex items-center gap-3"><Avatar emp={e} size="sm" /><div><p className="font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{e.id} · {e.designation}</p></div></div></td>
              <td>{e.role}</td><td>{e.department}</td><td>{e.location}</td><td>{fmtDate(e.joined)}</td>{isAdmin && <td className="font-semibold">{inr(e.salary)}</td>}
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}
