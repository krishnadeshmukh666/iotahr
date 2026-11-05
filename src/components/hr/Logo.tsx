import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const companyLogoQuery = {
  queryKey: ["company-logo"],
  queryFn: async () => {
    const { data } = await supabase.rpc("get_company_logo");
    return (data as string | null) ?? null;
  },
  staleTime: 5 * 60_000,
};

export function Logo({ compact, inverted }: { compact?: boolean; inverted?: boolean }) {
  const { data: logo } = useQuery(companyLogoQuery);
  return (
    <div className="flex items-center gap-2.5 px-1">
      {logo ? (
        <img src={logo} alt="Company logo" className="h-9 w-9 shrink-0 rounded-xl bg-card object-contain" />
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary font-display text-lg font-bold text-primary-foreground">
          ι
        </div>
      )}
      {!compact && (
        <div className="leading-tight">
          <p className={cn("font-display text-[15px] font-semibold", inverted ? "text-sidebar-accent-foreground" : "text-foreground")}>Iota Diagnostic</p>
          <p className={cn("text-[11px] uppercase tracking-[0.14em]", inverted ? "text-sidebar-foreground/60" : "text-muted-foreground")}>People Hub</p>
        </div>
      )}
    </div>
  );
}
