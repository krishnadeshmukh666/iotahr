import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Search, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, Field, PageHeader, useUser } from "@/components/hr/ui";
import { departments, jobs as defaultJobs, type Job } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { useApplications, useDbItems } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/jobs")({
  head: () => seo("Job Openings", "Internal vacancies across Iota Diagnostic departments and centres."),
  component: Page,
});

function Page() {
  const user = useUser();
  const [apps, setApps] = useApplications();
  const [allJobs] = useDbItems<Job>("jobs", defaultJobs);
  const jobs = allJobs.filter((j: any) => j.status !== "Closed");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const [sel, setSel] = useState<Job | null>(null);
  const [note, setNote] = useState("");
  const list = jobs.filter((j) => (dept === "All" || j.department === dept) && (j.title + j.skills.join(" ")).toLowerCase().includes(q.toLowerCase()));
  const applied = (id: string) => apps.some((a) => a.jobId === id && a.empId === user.id);
  return (
    <>
      <PageHeader title="Job Openings" subtitle="Grow your career within Iota Diagnostic" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-9" placeholder="Search by title or skill" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="field sm:w-48" value={dept} onChange={(e) => setDept(e.target.value)}><option>All</option>{departments.map((d) => <option key={d}>{d}</option>)}</select>
      </div>
      {list.length === 0 ? <Empty text="No openings match." /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((j) => (
            <div key={j.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{j.title}</h3>{applied(j.id) && <span className="rounded-full bg-success/12 px-2.5 py-0.5 text-xs font-semibold text-success">Applied</span>}</div>
              <p className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{j.department} · {j.type}</span><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{j.location}</span><span>{j.experience}</span></p>
              <p className="mt-3 flex-1 text-sm text-muted-foreground">{j.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{j.skills.map((s) => <span key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs">{s}</span>)}</div>
              <div className="mt-4 flex items-center justify-between"><span className="text-xs text-muted-foreground">Posted {fmtDate(j.posted)}</span><Button size="sm" disabled={applied(j.id)} onClick={() => setSel(j)}>{applied(j.id) ? "Applied" : "Apply"}</Button></div>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Apply · {sel?.title}</DialogTitle><DialogDescription>Your profile ({user.id}) will be shared with HR and your manager.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (note.trim().length < 20) return toast.error("Tell us why you're a fit (min 20 characters)"); setApps((a) => [...a, { jobId: sel!.id, empId: user.id, note, at: new Date().toISOString() }]); toast.success("Application submitted"); setSel(null); setNote(""); }}>
            <Field label="Why are you a good fit?"><textarea className="field h-32 py-2" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <Button type="submit" className="w-full">Submit application</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
