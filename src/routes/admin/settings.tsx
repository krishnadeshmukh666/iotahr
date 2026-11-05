import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, Empty, Field, PageHeader, Panel, StatusBadge } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/admin/functions";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/settings")({
  head: () => seo("Admin settings", "Company info, working hours, holidays and security."),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const [holidayOpen, setHolidayOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [totp, setTotp] = useState<{ id: string; qr: string; uri: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");

  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => (await supabase.from("company_settings").select("*").eq("id", 1).single()).data,
  });
  const { data: holidays = [] } = useQuery({
    queryKey: ["admin-holidays"],
    queryFn: async () => (await supabase.from("holidays").select("*").order("holiday_date")).data ?? [],
  });
  const { data: factors, refetch: refetchFactors } = useQuery({
    queryKey: ["admin-mfa"],
    queryFn: async () => (await supabase.auth.mfa.listFactors()).data,
  });
  const totpEnrolled = factors?.totp?.some((f) => f.status === "verified") ?? false;

  const saveSettings = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("company_settings").update({
      company_name: String(f.get("company_name")),
      work_start: String(f.get("work_start")),
      work_end: String(f.get("work_end")),
      timezone: String(f.get("timezone")),
    }).eq("id", 1);
    setBusy(false);
    if (error) return toast.error("Could not save settings");
    await logAuditEvent({ data: { action: "update_settings", entity: "company_settings" } });
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
  };

  const addHoliday = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("holidays").insert({ name: String(f.get("name")), holiday_date: String(f.get("date")) });
    setBusy(false);
    if (error) return toast.error("Could not add holiday (date may already exist)");
    toast.success("Holiday added");
    setHolidayOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-holidays"] });
  };

  const removeHoliday = async (id: string) => {
    const { error } = await supabase.from("holidays").delete().eq("id", id);
    if (error) return toast.error("Could not remove holiday");
    toast.success("Holiday removed");
    qc.invalidateQueries({ queryKey: ["admin-holidays"] });
  };

  const startTotp = async () => {
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Admin console" });
    if (error || !data) return toast.error("Could not start two-factor setup");
    setTotp({ id: data.id, qr: data.totp.qr_code, uri: data.totp.uri });
  };

  const verifyTotp = async () => {
    if (!totp) return;
    setBusy(true);
    const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
    if (cErr) { setBusy(false); return toast.error("Could not start verification"); }
    const { error } = await supabase.auth.mfa.verify({ factorId: totp.id, challengeId: challenge.id, code: totpCode });
    setBusy(false);
    if (error) return toast.error("Incorrect code — try again");
    await logAuditEvent({ data: { action: "enable_totp", entity: "auth" } });
    toast.success("Two-factor authentication enabled");
    setTotp(null);
    setTotpCode("");
    refetchFactors();
  };

  const setLogo = async (logo: string | null) => {
    setBusy(true);
    const { error } = await supabase.from("company_settings").update({ logo_data: logo } as any).eq("id", 1);
    setBusy(false);
    if (error) return toast.error("Could not update logo");
    await logAuditEvent({ data: { action: logo ? "update_logo" : "remove_logo", entity: "company_settings" } });
    toast.success(logo ? "Logo updated" : "Logo removed");
    qc.invalidateQueries({ queryKey: ["company-logo"] });
    qc.invalidateQueries({ queryKey: ["admin-settings"] });
  };

  const onLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return toast.error("Use a PNG, JPG, WEBP or SVG image");
    if (file.size > 280_000) return toast.error("Logo must be under 280 KB");
    const reader = new FileReader();
    reader.onload = () => setLogo(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Super Admin only" />
      <Panel className="mb-4" title="Company logo">
        <div className="flex flex-wrap items-center gap-4">
          {(settings as any)?.logo_data ? (
            <img src={(settings as any).logo_data} alt="Company logo" className="h-16 w-16 rounded-xl border bg-card object-contain" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary font-display text-2xl font-bold text-primary-foreground">ι</div>
          )}
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Shown in the sidebar and sign-in pages. Square PNG/JPG/WEBP/SVG, under 280 KB.</p>
            <div className="flex gap-2">
              <Button asChild size="sm" disabled={busy}>
                <label className="cursor-pointer">Upload logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={onLogoFile} /></label>
              </Button>
              {(settings as any)?.logo_data && <Button size="sm" variant="outline" disabled={busy} onClick={() => setLogo(null)}>Remove</Button>}
            </div>
          </div>
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Company & working hours">
          {settings && (
            <form onSubmit={saveSettings} className="space-y-4">
              <Field label="Company name"><input name="company_name" className="field" defaultValue={settings.company_name} required /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Work starts"><input name="work_start" type="time" className="field" defaultValue={settings.work_start?.slice(0, 5)} required /></Field>
                <Field label="Work ends"><input name="work_end" type="time" className="field" defaultValue={settings.work_end?.slice(0, 5)} required /></Field>
              </div>
              <Field label="Timezone"><input name="timezone" className="field" defaultValue={settings.timezone} required /></Field>
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save settings</Button>
            </form>
          )}
        </Panel>

        <Panel title="Two-factor authentication" action={totpEnrolled ? <StatusBadge status="Approved" /> : <StatusBadge status="Pending" />}>
          {totpEnrolled ? (
            <p className="text-sm text-muted-foreground">TOTP is enabled on your account. You'll be asked for a code at every sign-in.</p>
          ) : totp ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Scan this QR code with your authenticator app, then enter the 6-digit code.</p>
              <img src={totp.qr} alt="TOTP QR code" className="h-40 w-40 rounded-lg border" />
              <Field label="6-digit code">
                <input className="field tracking-[0.3em]" inputMode="numeric" maxLength={6} value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <Button onClick={verifyTotp} disabled={busy || totpCode.length !== 6}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Verify & enable</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Two-factor authentication is strongly recommended for Super Admins. Once enabled, sign-in requires a code from your authenticator app.</p>
              <Button variant="outline" onClick={startTotp}>Set up two-factor authentication</Button>
            </div>
          )}
        </Panel>
      </div>

      <Panel className="mt-4" title="Holidays" action={<Button size="sm" variant="outline" onClick={() => setHolidayOpen(true)}><Plus className="mr-1 h-4 w-4" />Add holiday</Button>}>
        {holidays.length === 0 ? <Empty text="No holidays configured." /> : (
          <DataTable head={["Name", "Date", ""]}>
            {holidays.map((h: any) => (
              <tr key={h.id}>
                <td className="font-medium">{h.name}</td>
                <td>{fmtDate(h.holiday_date)}</td>
                <td><Button size="sm" variant="outline" onClick={() => removeHoliday(h.id)}><Trash2 className="h-4 w-4" /></Button></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>

      <Dialog open={holidayOpen} onOpenChange={setHolidayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add holiday</DialogTitle><DialogDescription>Company-wide holiday.</DialogDescription></DialogHeader>
          <form onSubmit={addHoliday} className="space-y-4">
            <Field label="Name"><input name="name" className="field" required /></Field>
            <Field label="Date"><input name="date" type="date" className="field" required /></Field>
            <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
