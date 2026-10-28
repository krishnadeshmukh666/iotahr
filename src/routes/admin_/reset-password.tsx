import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/hr/Logo";
import { Field } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { passwordStrength } from "@/lib/admin/password";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin_/reset-password")({
  ssr: false,
  head: () => seo("Set a new password", "Set a new password for the Iota Diagnostic HRMS admin console."),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(pw);

  useEffect(() => {
    // Recovery / invite links arrive with tokens in the URL hash; supabase-js
    // exchanges them automatically and fires PASSWORD_RECOVERY / SIGNED_IN.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (pw.length < 12) return setError("Password must be at least 12 characters");
    if (strength.score < 3) return setError("Choose a stronger password (mix upper/lowercase, numbers and symbols)");
    if (pw !== pw2) return setError("Passwords do not match");
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setLoading(false);
    if (err) return setError("Could not update the password. The link may have expired — request a new one.");
    toast.success("Password updated. You can sign in now.");
    navigate({ to: "/admin/login" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-2xl border bg-card p-8 shadow-card">
          <h1 className="text-xl font-semibold">Set a new password</h1>
          {!ready ? (
            <p className="mt-3 text-sm text-muted-foreground">This reset link is invalid or has expired. Please request a new one from the sign-in page.</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <Field label="New password">
                <input className="field" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              </Field>
              {pw && (
                <div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength.score ? strength.color : "bg-muted"}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{strength.label} · minimum 12 characters</p>
                </div>
              )}
              <Field label="Confirm password">
                <input className="field" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
              </Field>
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Update password</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
