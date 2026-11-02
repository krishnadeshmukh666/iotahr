import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Bell, CalendarDays, PartyPopper, CalendarPlus, Clock, ClipboardEdit, Wallet, DoorOpen,
  LifeBuoy, Laptop, BarChart3, Trophy, Receipt, Briefcase, BookOpen, Network, ShieldCheck, Users,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { Logo } from "./Logo";
import { useUser } from "./ui";

type Item = { title: string; url: string; icon: typeof Bell };
const groups: { label: string; items: Item[]; roles?: string[] }[] = [
  { label: "Overview", items: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Notifications", url: "/notifications", icon: Bell },
  ]},
  { label: "Time & Leave", items: [
    { title: "Leave Calendar", url: "/leave-calendar", icon: CalendarDays },
    { title: "Holidays", url: "/holidays", icon: PartyPopper },
    { title: "Apply Leave", url: "/apply-leave", icon: CalendarPlus },
    { title: "My In-Out", url: "/attendance", icon: Clock },
    { title: "Regularization", url: "/regularization", icon: ClipboardEdit },
  ]},
  { label: "Pay & Requests", items: [
    { title: "Payslips", url: "/payslips", icon: Wallet },
    { title: "Bill Reimbursement", url: "/reimbursement", icon: Receipt },
    { title: "Tickets", url: "/tickets", icon: LifeBuoy },
    { title: "My Assets", url: "/assets", icon: Laptop },
    { title: "Separation", url: "/separation", icon: DoorOpen },
  ]},
  { label: "Organization", items: [
    { title: "Ranking", url: "/ranking", icon: Trophy },
    { title: "Job Openings", url: "/jobs", icon: Briefcase },
    { title: "Policies", url: "/policies", icon: BookOpen },
    { title: "Organization Tree", url: "/org-tree", icon: Network },
  ]},
  { label: "HR Console", roles: ["HR", "Admin"], items: [
    { title: "Reports", url: "/reports", icon: BarChart3 },
    { title: "Approvals", url: "/approvals", icon: ShieldCheck },
    { title: "Employees", url: "/employees", icon: Users },
  ]},
];

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const user = useUser();
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border py-4">
        <Logo compact={collapsed} inverted />
      </SidebarHeader>
      <SidebarContent>
        {groups.filter((g) => !g.roles || g.roles.includes(user.role)).map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel className="text-sidebar-foreground/50">{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((it) => (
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
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
