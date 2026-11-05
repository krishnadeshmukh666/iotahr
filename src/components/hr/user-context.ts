import { createContext, useContext } from "react";
import type { Employee } from "@/lib/data";

// Kept in its own small module so editing ui.tsx (hot reload) never recreates the context.
export const UserContext = createContext<Employee | null>(null);
export function useUser() {
  const u = useContext(UserContext);
  if (!u) throw new Error("useUser outside authenticated layout");
  return u;
}
