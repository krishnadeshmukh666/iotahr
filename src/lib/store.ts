import { useCallback, useEffect, useState } from "react";
import {
  employees, seedLeaves, seedRegularizations, seedTickets, seedReimbursements,
  seedAssets, seedNotifications, type Employee, type LeaveRequest, type Regularization, type Ticket,
  type Reimbursement, type Asset, type Notice, type Separation,
} from "./data";

// Mock persistence layer (browser storage). Swap these for API calls when a real backend is added.
const KEY = "iota-hrms:";
const listeners = new Map<string, Set<() => void>>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(KEY + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function write<T>(key: string, v: T) {
  localStorage.setItem(KEY + key, JSON.stringify(v));
  listeners.get(key)?.forEach((l) => l());
}

export function useStored<T>(key: string, fallback: T) {
  const [val, setVal] = useState<T>(fallback);
  useEffect(() => {
    setVal(read(key, fallback));
    const l = () => setVal(read(key, fallback));
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(l);
    return () => { listeners.get(key)!.delete(l); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback((next: T | ((p: T) => T)) => {
    const cur = read(key, fallback);
    write(key, typeof next === "function" ? (next as (p: T) => T)(cur) : next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [val, set] as const;
}

export const useLeaves = () => useStored<LeaveRequest[]>("leaves", seedLeaves);
export const useRegs = () => useStored<Regularization[]>("regs", seedRegularizations);
export const useTickets = () => useStored<Ticket[]>("tickets", seedTickets);
export const useReimb = () => useStored<Reimbursement[]>("reimb", seedReimbursements);
export const useAssets = () => useStored<Asset[]>("assets", seedAssets);
export const useNotices = () => useStored<Notice[]>("notices", seedNotifications);
export const useSeparations = () => useStored<Separation[]>("separations", []);
export const useApplications = () => useStored<{ jobId: string; empId: string; note: string; at: string }[]>("applications", []);

export interface Punch { date: string; inAt: number | null; outAt: number | null; }
export const usePunch = (empId: string) => useStored<Punch[]>("punch:" + empId, []);

// ---- Auth (real backend accounts; the HR profile is matched by work email) ----
export async function login(identifier: string, password: string): Promise<string | null> {
  const { adminPasswordSignIn } = await import("./admin/functions");
  const res = await adminPasswordSignIn({ data: { email: identifier.trim(), password } });
  if (!res.ok) return res.error;
  const { supabase } = await import("@/integrations/supabase/client");
  const { error } = await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token });
  return error ? "Could not start your session. Please try again." : null;
}
export async function logout() {
  const { supabase } = await import("@/integrations/supabase/client");
  await supabase.auth.signOut();
}
/** Resolves the signed-in user from the verified backend session (never from browser-stored IDs). */
export async function loadSessionUser(): Promise<Employee | null> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: roleRows }, { data: emp }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("employees").select("*").eq("user_id", user.id).maybeSingle(),
  ]);
  const roles = (roleRows ?? []).map((r) => r.role as string);
  // Deactivated employees (no readable active row and no staff role) lose access immediately.
  if (!emp && roles.length === 0) { await supabase.auth.signOut(); return null; }
  const role: Employee["role"] = roles.includes("super_admin") ? "Admin" : roles.includes("hr_admin") ? "HR" : "Employee";
  const email = (user.email ?? "").toLowerCase();
  const mock = employees.find((e) => e.email.toLowerCase() === email);
  if (mock) return { ...mock, role, mlEligible: emp?.menstrual_leave_eligible ?? mock.mlEligible };
  return {
    id: emp?.employee_code ?? user.id.slice(0, 8), name: emp?.full_name ?? email, email, role,
    designation: emp?.designation ?? "", department: emp?.department ?? "", managerId: null, phone: "",
    joined: emp?.joining_date ?? new Date().toISOString().slice(0, 10), location: emp?.location ?? "", salary: 0,
    mlEligible: emp?.menstrual_leave_eligible ?? false,
  };
}
export const getEmployee = (id: string | null | undefined) => employees.find((e) => e.id === id);

export const nextId = (prefix: string, list: { id: string }[]) =>
  `${prefix}-${Math.max(100, ...list.map((x) => parseInt(x.id.split("-")[1]) || 0)) + 1}`;
