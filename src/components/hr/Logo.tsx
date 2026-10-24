import { cn } from "@/lib/utils";

export function Logo({ compact, inverted }: { compact?: boolean; inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary font-display text-lg font-bold text-primary-foreground">
        ι
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className={cn("font-display text-[15px] font-semibold", inverted ? "text-sidebar-accent-foreground" : "text-foreground")}>Iota Diagnostic</p>
          <p className={cn("text-[11px] uppercase tracking-[0.14em]", inverted ? "text-sidebar-foreground/60" : "text-muted-foreground")}>People Hub</p>
        </div>
      )}
    </div>
  );
}
