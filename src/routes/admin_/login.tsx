import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/hr/Logo";
import { Field } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { checkLoginLockout, clearLoginFailures, recordLoginFailure } from "@/lib/admin/functions";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin_/login")({
  ssr: false,
  head: () => seo("Admin sign in", "Secure sign in to the Iota Diagnostic HRMS admin console."),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaFactor, setMfaFactor] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email) || !pw) return setError("Invalid credentials");
    setLoading(true);
    try {
      const lock = await checkLoginLockout({ data: { email } });
      if (lock.locked) {
        setError(`Too many failed attempts. Try again in about ${lock.retryAfterMinutes} minutes.`);
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: pw });
      if (signInError) {
        const res = await recordLoginFailure({ data: { email } });
        setError(res.locked ? "Too many failed attempts. Account locked for 15 minutes." : "Invalid credentials");
        return;
      }
      // If the user has a verified TOTP factor, require the second step.
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.nextLevel === "aal2" && aal.currentLevel === "aal1") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totp = factors?.totp?.find((f) => f.status === "verified");
        if (totp) {
          setMfaFactor(totp.id);
          return;
        }
      }
      await clearLoginFailures({ data: { email } });
      toast.success("Signed in");
      navigate({ to: "/admin" });
    } finally {
      setLoading(false);
    }
  };

  const submitMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaFactor || mfaCode.length !== 6) return setError("Enter the 6-digit code from your authenticator app");
    setLoading(true);
    try {
      const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId: mfaFactor });
      if (cErr) return setError("Could not start verification. Try again.");
      const { error: vErr } = await supabase.auth.mfa.verify({ factorId: mfaFactor, challengeId: challenge.id, code: mfaCode });
      if (vErr) return setError("Incorrect code. Try again.");
      await clearLoginFailures({ data: { email } });
      toast.success("Signed in");
      navigate({ to: "/admin" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-2xl border bg-card p-8 shadow-card">
          <div className="mb-6 flex items-center gap-3">
            <span className="rounded-lg bg-primary/12 p-2 text-primary"><ShieldCheck className="h-5 w-5" /></span>
            <div>
              <h1 className="text-xl font-semibold">Admin Console</h1>
              <p className="text-xs text-muted-foreground">Restricted access · authorized staff only</p>
            </div>
          </div>

          {mfaFactor ? (
            <form onSubmit={submitMfa} className="space-y-4" noValidate>
              <Field label="Two-factor code">
                <input className="field tracking-[0.3em]" inputMode="numeric" maxLength={6} value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" autoComplete="one-time-code" />
              </Field>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Verify</Button>
            </form>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Work email">
                <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@iotadiagnostic.in" autoComplete="username" />
              </Field>
              <Field label="Password">
                <div className="relative">
                  <input className="field pr-10" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label="Toggle password">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                </div>
              </Field>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign in</Button>
              <div className="text-center text-sm">
                <Link to="/admin/forgot-password" className="font-medium text-primary hover:underline">Forgot password?</Link>
              </div>
            </form>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Accounts are created by invitation only. Contact your Super Admin.</p>
      </div>
    </div>
  );
}
