import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useUser } from "./ui";

export function StaffOnly({ children }: { children: ReactNode }) {
  const user = useUser();
  if (user.role === "Employee")
    return (
      <div className="mx-auto mt-16 max-w-md rounded-xl border bg-card p-8 text-center shadow-card">
        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="mt-3 text-xl font-semibold">Access restricted</h1>
        <p className="mt-1 text-sm text-muted-foreground">This area is available to HR and Admin users only.</p>
      </div>
    );
  return <>{children}</>;
}
