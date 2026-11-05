import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const employeePhotosQuery = {
  queryKey: ["employee-photos"],
  queryFn: async () => {
    const { data } = await supabase.rpc("get_employee_photos");
    const map: Record<string, string> = {};
    for (const r of (data as { email: string; photo_data: string }[] | null) ?? []) map[r.email] = r.photo_data;
    return map;
  },
  staleTime: 5 * 60_000,
};
import { cn } from "@/lib/utils";
import { avatarTone, initials, type Employee } from "@/lib/data";

export const UserContext = createContext<Employee | null>(null);
export function useUser() {
  const u = useContext(UserContext);
  if (!u) throw new Error("useUser outside authenticated layout");
  return u;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-foreground sm:text-[1.65rem]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-card", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const tones: Record<string, string> = {
  Approved: "bg-success/12 text-success", Present: "bg-success/12 text-success", Resolved: "bg-success/12 text-success", Paid: "bg-success/12 text-success", Returned: "bg-success/12 text-success", "On Time": "bg-success/12 text-success",
  Pending: "bg-warning/20 text-warning-foreground", Late: "bg-warning/20 text-warning-foreground", "In Progress": "bg-info/12 text-info", Open: "bg-info/12 text-info", "Return Requested": "bg-warning/20 text-warning-foreground", Medium: "bg-warning/20 text-warning-foreground",
  Rejected: "bg-destructive/12 text-destructive", Absent: "bg-destructive/12 text-destructive", High: "bg-destructive/12 text-destructive", Withdrawn: "bg-muted text-muted-foreground",
  Leave: "bg-chart-2/12 text-chart-2", Holiday: "bg-primary/12 text-primary", Weekend: "bg-muted text-muted-foreground", Closed: "bg-muted text-muted-foreground", "In Use": "bg-primary/12 text-primary", Low: "bg-muted text-muted-foreground",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tones[status] ?? "bg-muted text-muted-foreground")}>{status}</span>;
}

export function Avatar({ emp, size = "md" }: { emp: Pick<Employee, "id" | "name"> & { email?: string }; size?: "sm" | "md" | "lg" }) {
  const { data: photos } = useQuery(employeePhotosQuery);
  const photo = emp.email ? photos?.[emp.email.toLowerCase()] : undefined;
  const s = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-16 w-16 text-xl" : "h-10 w-10 text-sm";
  const tone = avatarTone(emp.id);
  const bg: Record<string, string> = { "chart-1": "bg-chart-1", "chart-2": "bg-chart-2", "chart-3": "bg-chart-3", "chart-4": "bg-chart-4", "chart-5": "bg-chart-5" };
  if (photo) return <img src={photo} alt={emp.name} className={cn("shrink-0 rounded-full object-cover", s)} />;
  return <div className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold text-primary-foreground", s, bg[tone])}>{initials(emp.name.replace("Dr. ", ""))}</div>;
}

export function Stat({ label, value, hint, icon, tone = "primary" }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; tone?: "primary" | "success" | "warning" | "destructive" | "navy" }) {
  const t = { primary: "bg-primary/12 text-primary", success: "bg-success/12 text-success", warning: "bg-warning/20 text-warning-foreground", destructive: "bg-destructive/12 text-destructive", navy: "bg-navy/10 text-navy" }[tone];
  return (
    <div className="rounded-xl border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {icon && <span className={cn("rounded-lg p-2", t)}>{icon}</span>}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Field({ label, error, children, className }: { label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error && <span className="block text-xs text-destructive">{error}</span>}
    </label>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</div>;
}

export function DataTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
    </div>
  );
}
