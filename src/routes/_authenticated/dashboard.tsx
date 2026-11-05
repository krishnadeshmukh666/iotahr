import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import {
  LogIn, LogOut, Timer, TrendingUp, Flame, CheckCircle2, CalendarPlus, ClipboardEdit, Wallet, LifeBuoy, Receipt,
  PartyPopper, Sun, Moon, Sunrise, ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, Panel, Stat, StatusBadge, useUser } from "@/components/hr/ui";
import { attendanceHistory, holidays, LATE_AFTER, SHIFT_HOURS, SHIFT_WINDOW_END, SHIFT_WINDOW_START, toISO } from "@/lib/data";
import { durationHMS, fmtDate, istClock, istLongDate } from "@/lib/format";
import { leaveBalance, streak } from "@/lib/hr";
import { useLeaves, usePunch, useRegs, useReimb, useTickets } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => seo("Dashboard", "Your attendance, shift timer, leave balance and quick actions at a glance."),
  component: Dashboard,
});

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}
const timeOf = (ms: number) => new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(ms);

function Dashboard() {
  const user = useUser();
  const now = useNow();
  const today = toISO(now);
  const [punches, setPunches] = usePunch(user.id);
  const [leaves] = useLeaves();
  const [regs] = useRegs();
  const [tickets] = useTickets();
  const [reimb] = useReimb();
  const todayPunch = punches.find((p) => p.date === today);
  const history = useMemo(() => attendanceHistory(user.id, 45), [user.id]);
  const week = history.slice(-7);
  const weekWorked = week.filter((d) => d.hours > 0);
  const avg = weekWorked.length ? weekWorked.reduce((s, d) => s + d.hours, 0) / weekWorked.length : 0;
  const onTime = weekWorked.length ? Math.round((weekWorked.filter((d) => d.status === "Present").length / weekWorked.length) * 100) : 0;
  const month = history.filter((d) => d.date.slice(0, 7) === today.slice(0, 7));
  const count = (s: string) => month.filter((d) => d.status === s).length;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const attended = count("Present") + count("Late") + (todayPunch?.inAt ? 1 : 0);
  const balance = leaveBalance(leaves, user.id);
  const upcoming = holidays.filter((h) => h.date >= today).slice(0, 4);
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(now));
  const greet = hour < 12 ? ["Good morning", Sunrise] : hour < 17 ? ["Good afternoon", Sun] : ["Good evening", Moon];
  const GreetIcon = greet[1] as typeof Sun;

  const isHR = user.role !== "Employee";
  const actionHub = [
    { label: "Leave requests", n: leaves.filter((l) => (isHR || l.empId === user.id) && l.status === "Pending").length, to: isHR ? "/approvals" : "/apply-leave" },
    { label: "Regularizations", n: regs.filter((r) => (isHR || r.empId === user.id) && r.status === "Pending").length, to: isHR ? "/approvals" : "/regularization" },
    { label: "Open tickets", n: tickets.filter((t) => (isHR || t.empId === user.id) && !["Resolved", "Closed"].includes(t.status)).length, to: "/tickets" },
    { label: "Reimbursements", n: reimb.filter((r) => (isHR || r.empId === user.id) && r.status === "Pending").length, to: isHR ? "/approvals" : "/reimbursement" },
  ];

  const checkIn = () => {
    setPunches((p) => [...p.filter((x) => x.date !== today), { date: today, inAt: Date.now(), outAt: null }]);
    const late = hour > 11 || (hour === 11 && now.getMinutes() > 0);
    toast.success(`Checked in at ${istClock(now)}`, { description: late ? "Marked as late (after 11:00 AM — 9 hours no longer fit before 08:00 PM)" : "You're on time. Have a great shift!" });
  };
  const checkOut = () => {
    setPunches((p) => p.map((x) => (x.date === today ? { ...x, outAt: Date.now() } : x)));
    toast.success(`Checked out at ${istClock(now)}`);
  };
  const worked = todayPunch?.inAt ? (todayPunch.outAt ?? now.getTime()) - todayPunch.inAt : 0;
  const shiftPct = Math.min(100, (worked / (SHIFT_HOURS * 3600 * 1000)) * 100);

  const quick = [
    { label: "Apply Leave", to: "/apply-leave", icon: CalendarPlus },
    { label: "Regularize", to: "/regularization", icon: ClipboardEdit },
    { label: "Payslips", to: "/payslips", icon: Wallet },
    { label: "Tickets", to: "/tickets", icon: LifeBuoy },
    { label: "Reimbursement", to: "/reimbursement", icon: Receipt },
    { label: "Holidays", to: "/holidays", icon: PartyPopper },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-2xl bg-hero p-6 text-navy-foreground sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar emp={user} size="lg" />
            <div>
              <p className="flex items-center gap-2 text-sm opacity-80"><GreetIcon className="h-4 w-4" />{greet[0] as string}</p>
              <h1 className="font-display text-2xl font-semibold sm:text-3xl">{user.name}</h1>
              <p className="mt-1 text-sm opacity-80">{user.designation} · {user.department} · {user.id}</p>
            </div>
          </div>
          <div className="lg:text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums sm:text-4xl">{istClock(now)}</p>
            <p className="mt-1 text-sm opacity-80">{istLongDate(now)} · IST</p>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-navy-foreground/10" />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Shift */}
        <Panel title="Today's shift" action={<StatusBadge status={todayPunch?.outAt ? "Resolved" : todayPunch?.inAt ? "In Progress" : "Pending"} />}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-muted p-3"><p className="text-muted-foreground">Window opens</p><p className="font-semibold">{SHIFT_WINDOW_START}</p></div>
            <div className="rounded-lg bg-muted p-3"><p className="text-muted-foreground">Window closes</p><p className="font-semibold">{SHIFT_WINDOW_END}</p></div>
            <div className="rounded-lg bg-muted p-3"><p className="text-muted-foreground">Checked in</p><p className="font-semibold">{todayPunch?.inAt ? timeOf(todayPunch.inAt) : "—"}</p></div>
            <div className="rounded-lg bg-muted p-3"><p className="text-muted-foreground">Checked out</p><p className="font-semibold">{todayPunch?.outAt ? timeOf(todayPunch.outAt) : "—"}</p></div>
          </div>
          <div className="mt-5 text-center">
            <p className="flex items-center justify-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground"><Timer className="h-3.5 w-3.5" />Working hours</p>
            <p className="mt-1 font-mono text-4xl font-semibold tabular-nums text-primary">{durationHMS(worked)}</p>
            <Progress value={shiftPct} className="mt-3 h-2" />
            <p className="mt-1 text-xs text-muted-foreground">{shiftPct.toFixed(0)}% of {SHIFT_HOURS}-hour shift · flexible {SHIFT_WINDOW_START} – {SHIFT_WINDOW_END}</p>
          </div>
          <div className="mt-5">
            {!todayPunch?.inAt ? (
              <Button className="h-11 w-full" onClick={checkIn}><LogIn className="mr-2 h-4 w-4" />Check in</Button>
            ) : !todayPunch.outAt ? (
              <Button variant="destructive" className="h-11 w-full" onClick={checkOut}><LogOut className="mr-2 h-4 w-4" />Check out</Button>
            ) : (
              <p className="flex items-center justify-center gap-2 rounded-lg bg-success/12 py-3 text-sm font-medium text-success"><CheckCircle2 className="h-4 w-4" />Shift completed for today</p>
            )}
          </div>
        </Panel>

        {/* Weekly */}
        <Panel title="This week" className="xl:col-span-2">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Avg hours/day" value={avg.toFixed(1) + "h"} icon={<Timer className="h-4 w-4" />} />
            <Stat label="On-time" value={onTime + "%"} icon={<TrendingUp className="h-4 w-4" />} tone="success" />
            <Stat label="Day streak" value={streak(history)} icon={<Flame className="h-4 w-4" />} tone="warning" />
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={week.map((d) => ({ day: new Date(d.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }), hours: d.hours, status: d.status }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={[0, 10]} tickLine={false} axisLine={false} fontSize={12} width={28} />
                <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v: number) => [`${v} h`, "Worked"]} contentStyle={{ borderRadius: 10, border: "1px solid var(--border)" }} />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {week.map((d, i) => <Cell key={i} fill={d.status === "Late" ? "var(--warning)" : "var(--primary)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Monthly */}
      <Panel title={`${now.toLocaleDateString("en-IN", { month: "long", year: "numeric" })} summary`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="lg:w-72">
            <p className="font-display text-3xl font-semibold">{attended}<span className="text-lg text-muted-foreground">/{daysInMonth} days</span></p>
            <Progress value={(attended / daysInMonth) * 100} className="mt-3 h-2.5" />
            <p className="mt-1 text-xs text-muted-foreground">Attendance this month</p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-5">
            {(["Present", "Absent", "Late", "Leave", "Holiday"] as const).map((s) => (
              <div key={s} className="rounded-lg border p-3"><StatusBadge status={s} /><p className="mt-2 font-display text-2xl font-semibold">{count(s) + (s === "Present" && todayPunch?.inAt ? 1 : 0)}</p></div>
            ))}
          </div>
        </div>
      </Panel>

      {/* At a glance */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Leave balance" action={<Link to="/apply-leave" className="text-sm font-medium text-primary hover:underline">Apply</Link>}>
          <div className="space-y-3">
            {balance.map((b) => (
              <div key={b.key}>
                <div className="flex justify-between text-sm"><span>{b.name}</span>{b.total === null ? <span className="text-sm font-medium text-muted-foreground">As earned</span> : <span className="font-semibold">{b.available}<span className="text-muted-foreground">/{b.total}</span></span>}</div>
                {b.total !== null && <Progress value={((b.available ?? 0) / b.total) * 100} className="mt-1.5 h-1.5" />}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title={isHR ? "Action hub · approvals" : "Action hub"}>
          <ul className="divide-y">
            {actionHub.map((a) => (
              <li key={a.label}>
                <Link to={a.to} className="flex items-center justify-between py-3 text-sm hover:text-primary">
                  <span>{a.label}</span>
                  <span className="flex items-center gap-2"><span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">{a.n}</span><ArrowRight className="h-4 w-4 text-muted-foreground" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Upcoming holidays" action={<Link to="/holidays" className="text-sm font-medium text-primary hover:underline">View all</Link>}>
          <ul className="space-y-3">
            {upcoming.map((h) => (
              <li key={h.date} className="flex items-center gap-3">
                <div className="flex h-11 w-11 flex-col items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <span className="text-[10px] font-semibold uppercase">{new Date(h.date).toLocaleDateString("en-IN", { month: "short" })}</span>
                  <span className="text-sm font-bold leading-none">{h.date.slice(8)}</span>
                </div>
                <div><p className="text-sm font-medium">{h.name}</p><p className="text-xs text-muted-foreground">{fmtDate(h.date)} · {h.type}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Quick actions">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {quick.map((q) => (
            <Link key={q.label} to={q.to} className="group flex flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:border-primary hover:bg-accent">
              <span className="rounded-xl bg-primary/12 p-3 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><q.icon className="h-5 w-5" /></span>
              {q.label}
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}
