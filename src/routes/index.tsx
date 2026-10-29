import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck, Clock, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/hr/Logo";
import { Field } from "@/components/hr/ui";
import { DEMO_PASSWORD, demoAccounts, employees } from "@/lib/data";
import { currentUserId, login } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: () => { if (currentUserId()) throw redirect({ to: "/dashboard" }); },
  head: () => seo("Sign in", "Sign in to the Iota Diagnostic HRMS to manage attendance, leave, payslips and HR requests."),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ id?: string; pw?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [fpEmail, setFpEmail] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {};
    if (!id.trim()) er.id = "Enter your email or employee ID";
    if (!pw) er.pw = "Enter your password";
    else if (pw.length < 6) er.pw = "Password must be at least 6 characters";
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    setTimeout(() => {
      const res = login(id, pw, remember);
      setLoading(false);
      if (typeof res === "string") return setErrors({ form: res });
      toast.success(`Welcome back, ${res.name.split(" ")[res.name.startsWith("Dr.") ? 1 : 0]}!`);
      navigate({ to: "/dashboard" });
    }, 600);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-hero p-12 text-navy-foreground lg:flex lg:flex-col">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-display text-xl font-bold text-primary-foreground">ι</div>
          <div><p className="font-display text-lg font-semibold">Iota Diagnostic</p><p className="text-xs uppercase tracking-[0.16em] opacity-70">People Hub</p></div>
        </div>
        <div className="my-auto max-w-lg">
          <h1 className="font-display text-4xl font-semibold leading-tight">Precision in every report.<br />Care for every colleague.</h1>
          <p className="mt-4 text-base opacity-80">Attendance, leave, payroll and HR support for the people behind every diagnosis.</p>
          <ul className="mt-10 space-y-4 text-sm">
            {[[Clock, "One-tap check-in for the flexible 9-hour shift, 08:00 AM – 08:00 PM"], [Wallet, "Payslips and reimbursements in ₹, anytime"], [ShieldCheck, "Separate access for Employees, HR and Admin"]].map(([I, t], i) => {
              const Icon = I as typeof Clock;
              return <li key={i} className="flex items-center gap-3"><span className="rounded-lg bg-navy-foreground/10 p-2"><Icon className="h-4 w-4" /></span>{t as string}</li>;
            })}
          </ul>
        </div>
        <p className="text-xs opacity-60">© 2026 Iota Diagnostic Pvt. Ltd. · {employees.length} colleagues across 3 centres</p>
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full border border-navy-foreground/10" />
        <div className="pointer-events-none absolute -bottom-32 -right-10 h-[28rem] w-[28rem] rounded-full border border-navy-foreground/10" />
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h2 className="text-2xl font-semibold">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use your work email or employee ID.</p>
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <Field label="Email or Employee ID" error={errors.id}>
              <input className="field" value={id} onChange={(e) => setId(e.target.value)} placeholder="name@iotadiagnostic.in or IOTA005" autoComplete="username" />
            </Field>
            <Field label="Password" error={errors.pw}>
              <div className="relative">
                <input className="field pr-10" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label="Toggle password">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
            </Field>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2"><Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} />Remember me</label>
              <button type="button" onClick={() => setForgot(true)} className="font-medium text-primary hover:underline">Forgot password?</button>
            </div>
            {errors.form && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{errors.form}</p>}
            <Button type="submit" className="h-11 w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign in</Button>
          </form>

          <div className="mt-8 rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo accounts · password <span className="font-mono text-foreground">{DEMO_PASSWORD}</span></p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {demoAccounts.map((a) => (
                <button key={a.role} type="button" onClick={() => { setId(a.email); setPw(DEMO_PASSWORD); setErrors({}); }}
                  className="rounded-lg border px-2 py-2 text-sm font-medium transition hover:border-primary hover:bg-accent">{a.role}</button>
              ))}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={forgot} onOpenChange={setForgot}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset your password</DialogTitle><DialogDescription>We'll email a reset link to your registered work email.</DialogDescription></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(fpEmail)) return toast.error("Enter a valid email address"); toast.success(`Reset link sent to ${fpEmail} (demo)`); setForgot(false); setFpEmail(""); }} className="space-y-4">
            <Field label="Work email"><input className="field" value={fpEmail} onChange={(e) => setFpEmail(e.target.value)} placeholder="name@iotadiagnostic.in" /></Field>
            <Button type="submit" className="w-full">Send reset link</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
