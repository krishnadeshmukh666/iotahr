import { useCallback, useEffect, useState } from "react";
import {
  employees, DEMO_PASSWORD, seedLeaves, seedRegularizations, seedTickets, seedReimbursements,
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

// ---- Mock auth ----
export function login(identifier: string, password: string, remember: boolean): Employee | string {
  const id = identifier.trim().toLowerCase();
  const emp = employees.find((e) => e.email.toLowerCase() === id || e.id.toLowerCase() === id);
  if (!emp) return "No account found with that email or employee ID.";
  if (password !== DEMO_PASSWORD) return "Incorrect password. Try the demo password shown below.";
  (remember ? localStorage : sessionStorage).setItem(KEY + "session", emp.id);
  return emp;
}
export function logout() {
  localStorage.removeItem(KEY + "session");
  sessionStorage.removeItem(KEY + "session");
}
export function currentUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(KEY + "session") ?? sessionStorage.getItem(KEY + "session");
}
export const getEmployee = (id: string | null | undefined) => employees.find((e) => e.id === id);

export const nextId = (prefix: string, list: { id: string }[]) =>
  `${prefix}-${Math.max(100, ...list.map((x) => parseInt(x.id.split("-")[1]) || 0)) + 1}`;
