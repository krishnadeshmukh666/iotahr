import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, DataTable, Empty } from "@/components/hr/ui";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { useItems } from "@/components/admin/RequestQueue";
import { departments, jobs } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/jobs")({
  head: () => seo("Job openings", "Post internal vacancies and review employee applications."),
  component: JobsPage,
});

function JobsPage() {
  const { data: apps = [] } = useItems("applications");
  const { data: posted = [] } = useItems("jobs");
  const all = posted.length ? posted.map((p) => p.data) : jobs;
  const titleOf = (id: string) => all.find((j: any) => j.id === id)?.title ?? id;
  return (
    <>
      <PageHeader title="Job Openings" subtitle="Internal vacancies shown to employees" />
      <div className="space-y-6">
        <ItemEditor kind="jobs" title="Openings" defaults={jobs.map((j) => ({ ...j, status: "Open" }))}
          blank={() => ({ id: `JOB-${Date.now().toString().slice(-4)}`, type: "Full-time", status: "Open", posted: new Date().toISOString().slice(0, 10), skills: [] })}
          fields={[
            { key: "title", label: "Job title" },
            { key: "department", label: "Department", type: "select", options: departments },
            { key: "location", label: "Location" },
            { key: "experience", label: "Experience (e.g. 2-4 yrs)" },
            { key: "type", label: "Type", type: "select", options: ["Full-time", "Part-time", "Contract", "Internship"] },
            { key: "status", label: "Status", type: "select", options: ["Open", "Closed"] },
            { key: "description", label: "Description", type: "textarea" },
          ]}
          columns={[
            { label: "Title", render: (d) => <p className="font-medium">{d.title}</p> },
            { label: "Department", render: (d) => d.department },
            { label: "Location", render: (d) => d.location },
            { label: "Status", render: (d) => d.status ?? "Open" },
          ]} />
        <Panel title={`Applications (${apps.length})`}>
          {apps.length === 0 ? <Empty text="No applications yet." /> : (
            <DataTable head={["Employee", "Job", "Why a good fit", "Applied"]}>
              {apps.map((a) => <tr key={a.id}><td>{a.employees?.full_name ?? a.data.empId}</td><td>{titleOf(a.data.jobId)}</td><td className="max-w-72 text-sm">{a.data.note}</td><td>{fmtDate(a.created_at)}</td></tr>)}
            </DataTable>
          )}
        </Panel>
      </div>
    </>
  );
}
