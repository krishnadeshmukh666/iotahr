import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/hr/Logo";
import { Field } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin_/forgot-password")({
  ssr: false,
  head: () => seo("Reset admin password", "Request a password reset link for the Iota Diagnostic HRMS admin console."),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return;
    setLoading(true);
    // Always show the same message whether or not the email exists.
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/reset-password` });
    setLoading(false);
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-2xl border bg-card p-8 shadow-card">
          <h1 className="text-xl font-semibold">Reset your password</h1>
          {sent ? (
            <p className="mt-3 text-sm text-muted-foreground">
              If an account exists for <span className="font-medium text-foreground">{email}</span>, a reset link is on its way. The link expires shortly — check your spam folder too.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <Field label="Work email">
                <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@iotadiagnostic.in" />
              </Field>
              <Button type="submit" className="h-11 w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send reset link</Button>
            </form>
          )}
          <div className="mt-6 text-center text-sm">
            <Link to="/admin/login" className="font-medium text-primary hover:underline">Back to sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
