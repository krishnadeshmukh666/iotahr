import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LayoutDashboard, Users, Clock, CalendarDays, Wallet, LifeBuoy, Megaphone, Settings, ScrollText,
  LogOut, ShieldX, ShieldCheck, Receipt, Ticket, Laptop, DoorOpen, ClockAlert, Briefcase, PartyPopper, BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Logo } from "@/components/hr/Logo";
import { supabase } from "@/integrations/supabase/client";
import { getMyAdminAccess, type AdminRole } from "@/lib/admin/functions";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => seo("Admin Console", "Iota Diagnostic HRMS admin console."),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/admin/login" });
    const access = await getMyAdminAccess();
    return { email: data.user.email ?? "", access };
  },
  component: AdminLayout,
});

type Item = { title: string; url: string; icon: typeof LayoutDashboard; roles: AdminRole[] };
const ALL: AdminRole[] = ["super_admin", "hr_admin", "payroll_admin", "manager"];
const items: Item[] = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard, roles: ALL },
  { title: "Employees", url: "/admin/employees", icon: Users, roles: ["super_admin", "hr_admin"] },
  { title: "Attendance", url: "/admin/attendance", icon: Clock, roles: ["super_admin", "hr_admin", "manager"] },
  { title: "Leave", url: "/admin/leave", icon: CalendarDays, roles: ALL },
  { title: "ML Usage Report", url: "/admin/menstrual-report", icon: CalendarDays, roles: ["super_admin", "hr_admin"] },
  { title: "Payroll", url: "/admin/payroll", icon: Wallet, roles: ["super_admin", "payroll_admin"] },
  { title: "Regularization", url: "/admin/regularizations", icon: ClockAlert, roles: ["super_admin", "hr_admin"] },
  { title: "Reimbursements", url: "/admin/reimbursements", icon: Receipt, roles: ["super_admin", "hr_admin"] },
  { title: "Tickets", url: "/admin/tickets", icon: Ticket, roles: ["super_admin", "hr_admin"] },
  { title: "Assets", url: "/admin/assets", icon: Laptop, roles: ["super_admin", "hr_admin"] },
  { title: "Separations", url: "/admin/separations", icon: DoorOpen, roles: ["super_admin", "hr_admin"] },
  { title: "Holidays", url: "/admin/holidays", icon: PartyPopper, roles: ["super_admin", "hr_admin"] },
  { title: "Job Openings", url: "/admin/jobs", icon: Briefcase, roles: ["super_admin", "hr_admin"] },
  { title: "Reports", url: "/admin/reports", icon: BarChart3, roles: ["super_admin", "hr_admin"] },
  { title: "HR Requests", url: "/admin/requests", icon: LifeBuoy, roles: ["super_admin", "hr_admin"] },
  { title: "Announcements", url: "/admin/announcements", icon: Megaphone, roles: ["super_admin", "hr_admin"] },
  { title: "Settings", url: "/admin/settings", icon: Settings, roles: ["super_admin"] },
  { title: "Audit Log", url: "/admin/audit", icon: ScrollText, roles: ["super_admin"] },
];

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const IDLE_WARN_MS = 28 * 60 * 1000;

function AdminNav({ roles }: { roles: AdminRole[] }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const path = useRouterState({ select: (r) => r.location.pathname });
  const visible = items.filter((i) => i.roles.some((r) => roles.includes(r)));
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border py-4">
        <Logo compact={collapsed} inverted />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {visible.map((it) => (
                <SidebarMenuItem key={it.url}>
                  <SidebarMenuButton asChild isActive={path === it.url} tooltip={it.title}
                    className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
                    <Link to={it.url} onClick={() => setOpenMobile(false)}>
                      <it.icon className="h-4 w-4" />
                      <span>{it.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function AdminLayout() {
  const { email, access } = Route.useRouteContext();
  const navigate = useNavigate();
  const [warnOpen, setWarnOpen] = useState(false);
  const lastActivity = useRef(Date.now());

  const signOut = useCallback(async (reason?: string) => {
    await supabase.auth.signOut();
    if (reason) toast.info(reason);
    navigate({ to: "/admin/login", replace: true });
  }, [navigate]);

  useEffect(() => {
    if (!access.isStaff) return;
    const bump = () => { lastActivity.current = Date.now(); setWarnOpen(false); };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const timer = setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle >= IDLE_LIMIT_MS) void signOut("Signed out after 30 minutes of inactivity.");
      else if (idle >= IDLE_WARN_MS) setWarnOpen(true);
    }, 15000);
    return () => { events.forEach((e) => window.removeEventListener(e, bump)); clearInterval(timer); };
  }, [access.isStaff, signOut]);

  if (!access.isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-card">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/12 text-destructive"><ShieldX className="h-7 w-7" /></span>
          <h1 className="text-2xl font-semibold">403 · Access denied</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your account ({email}) does not have an admin role. Contact your Super Admin if you believe this is a mistake.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button onClick={() => signOut()} className="inline-flex items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent">
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AdminNav roles={access.roles} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur">
            <SidebarTrigger />
            <span className="hidden items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary sm:flex">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Console
            </span>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right leading-tight sm:block">
                <p className="text-sm font-semibold">{access.fullName || email}</p>
                <p className="text-xs capitalize text-muted-foreground">{access.roles.join(", ").replaceAll("_", " ")}</p>
              </div>
              <button onClick={() => signOut()} className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Sign out">
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
      <AlertDialog open={warnOpen} onOpenChange={setWarnOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Session expiring soon</AlertDialogTitle>
            <AlertDialogDescription>You've been inactive for a while. For security, you'll be signed out in about 2 minutes.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => signOut()}>Sign out now</AlertDialogCancel>
            <AlertDialogAction onClick={() => { lastActivity.current = Date.now(); setWarnOpen(false); }}>Stay signed in</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
}
