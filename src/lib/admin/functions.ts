import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AdminRole = "super_admin" | "hr_admin" | "payroll_admin" | "manager" | "employee";
const STAFF_ROLES: AdminRole[] = ["super_admin", "hr_admin", "payroll_admin", "manager"];

type AuthedContext = { supabase: any; userId: string };

async function callerHasRole(ctx: AuthedContext, roles: AdminRole[]): Promise<boolean> {
  for (const role of roles) {
    const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: role });
    if (data === true) return true;
  }
  return false;
}

async function audit(ctx: AuthedContext, action: string, entity: string, entityId?: string, metadata: Record<string, unknown> = {}) {
  await ctx.supabase.rpc("log_audit", { _action: action, _entity: entity, _entity_id: entityId ?? null, _metadata: metadata });
}

// ---- Access check used by the /admin route guard ----
export const getMyAdminAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as unknown as AuthedContext;
    const { data: roleRows } = await ctx.supabase.from("user_roles").select("role").eq("user_id", ctx.userId);
    const roles = (roleRows ?? []).map((r: { role: AdminRole }) => r.role);
    const { data: profile } = await ctx.supabase.from("profiles").select("full_name").eq("id", ctx.userId).maybeSingle();
    const { data: employee } = await ctx.supabase.from("employees").select("id, full_name, department, designation").eq("user_id", ctx.userId).maybeSingle();
    return { roles, isStaff: roles.some((r: AdminRole) => STAFF_ROLES.includes(r)), fullName: profile?.full_name ?? "", employee: employee ?? null };
  });

// ---- Invite a new user (Super Admin only) ----
const inviteSchema = z.object({
  email: z.string().email().max(200).refine(
    (e) => e.trim().toLowerCase().endsWith("@" + (process.env.ALLOWED_INVITE_DOMAIN ?? "iotadiagnostic.in").toLowerCase()),
    "Invites are limited to company email addresses.",
  ),
  fullName: z.string().min(2).max(120),
  role: z.enum(["super_admin", "hr_admin", "payroll_admin", "manager", "employee"]),
  employeeCode: z.string().min(2).max(20),
  department: z.string().max(80).default(""),
  designation: z.string().max(80).default(""),
});

export const inviteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as AuthedContext;
    if (!(await callerHasRole(ctx, ["super_admin"]))) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const origin = new URL(getRequest().url).origin;
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      data: { full_name: data.fullName },
      redirectTo: `${origin}/admin/reset-password`,
    });
    if (error) throw new Error("Could not send the invite. The email may already be registered.");
    const uid = invited.user.id;
    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: data.role });
    await supabaseAdmin.from("employees").insert({
      user_id: uid,
      employee_code: data.employeeCode,
      full_name: data.fullName,
      email: data.email,
      department: data.department,
      designation: data.designation,
    });
    await audit(ctx, "invite_user", "auth.users", uid, { role: data.role, email: data.email });
    return { ok: true };
  });

// ---- Grant / revoke a role (Super Admin only) ----
const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["super_admin", "hr_admin", "payroll_admin", "manager", "employee"]),
  action: z.enum(["add", "remove"]),
});

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => roleSchema.parse(input))
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as AuthedContext;
    if (!(await callerHasRole(ctx, ["super_admin"]))) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.action === "remove" && data.role === "super_admin") {
      const { count } = await supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "super_admin");
      if ((count ?? 0) <= 1) throw new Error("Cannot remove the last Super Admin.");
    }
    if (data.action === "add") {
      await supabaseAdmin.from("user_roles").upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
    } else {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId).eq("role", data.role);
    }
    await audit(ctx, `role_${data.action}`, "user_roles", data.userId, { role: data.role });
    return { ok: true };
  });

// ---- Finalize / lock a payroll run (Payroll Admin or Super Admin) ----
export const setPayrollRunStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ runId: z.string().uuid(), status: z.enum(["finalized", "locked"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as AuthedContext;
    if (!(await callerHasRole(ctx, ["super_admin", "payroll_admin"]))) throw new Error("Forbidden");
    const { data: run } = await ctx.supabase.from("payroll_runs").select("status").eq("id", data.runId).single();
    if (run?.status === "locked") throw new Error("This payroll month is locked.");
    await ctx.supabase.from("payroll_runs").update({ status: data.status }).eq("id", data.runId);
    await audit(ctx, `payroll_${data.status}`, "payroll_runs", data.runId);
    return { ok: true };
  });

// ---- Audit logging from the client (authenticated staff actions) ----
export const logAuditEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      action: z.string().min(1).max(80),
      entity: z.string().min(1).max(80),
      entityId: z.string().max(120).optional(),
      metadata: z.record(z.string(), z.unknown()).default({}),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as AuthedContext;
    if (!(await callerHasRole(ctx, [...STAFF_ROLES, "employee"]))) throw new Error("Forbidden");
    await audit(ctx, data.action, data.entity, data.entityId, data.metadata);
    return { ok: true };
  });

// ---- Login lockout (public, generic responses; state lives server-side) ----
const emailSchema = z.object({ email: z.string().email().max(200) });
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const signInSchema = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) });

// Password sign-in performed server-side so lockout state can only change as a
// result of a real credential check (no public read/write/clear of lockout rows).
export const adminPasswordSignIn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => signInSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { createClient } = await import("@supabase/supabase-js");
    const email = data.email.trim().toLowerCase();
    const anon = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error } = await anon.auth.signInWithPassword({ email, password: data.password });
    const { data: row } = await supabaseAdmin.from("login_attempts").select("attempts, locked_until").eq("email", email).maybeSingle();
    const isLocked = !!row?.locked_until && new Date(row.locked_until).getTime() > Date.now();
    // Lock state is never revealed before the password is verified: wrong passwords always get the same reply.
    if (isLocked) {
      if (auth?.session) {
        await anon.auth.signOut();
        return { ok: false as const, error: "Too many failed attempts. Try again later." };
      }
      return { ok: false as const, error: "Invalid credentials" };
    }
    if (error || !auth.session) {
      const attempts = (row?.attempts ?? 0) + 1;
      const locked = attempts >= MAX_ATTEMPTS;
      await supabaseAdmin.from("login_attempts").upsert({
        email,
        attempts: locked ? 0 : attempts,
        locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null,
      });
      return { ok: false as const, error: "Invalid credentials" };
    }
    if (row) await supabaseAdmin.from("login_attempts").delete().eq("email", email);
    return { ok: true as const, access_token: auth.session.access_token, refresh_token: auth.session.refresh_token };
  });
