import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, Empty, Field, Panel } from "@/components/hr/ui";
import { supabase } from "@/integrations/supabase/client";
import type { DbKind } from "@/lib/store";
import { useItems, type ItemRow } from "./RequestQueue";

export type EditField = { key: string; label: string; type?: "text" | "date" | "number" | "select" | "textarea"; options?: string[] };

/** Add / edit / delete list for HR-managed records (assets, jobs, holidays). */
export function ItemEditor({ kind, title, fields, columns, blank, toRow, defaults }: {
  kind: DbKind; title: string; fields: EditField[]; columns: { label: string; render: (d: any, r: ItemRow) => ReactNode }[];
  blank: () => Record<string, any>; toRow?: (d: Record<string, any>) => Promise<{ user_id?: string | null; data: any } | null>;
  defaults?: Record<string, any>[];
}) {
  const qc = useQueryClient();
  const { data: rows = [], isLoading } = useItems(kind);
  const [edit, setEdit] = useState<{ id?: string; d: Record<string, any> } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-items", kind] });

  const save = async () => {
    if (!edit) return;
    if (fields.some((f) => f.type !== "textarea" && !String(edit.d[f.key] ?? "").trim())) return toast.error("Please fill in every field");
    const built = toRow ? await toRow(edit.d) : { data: edit.d };
    if (!built) return;
    const payload: any = { kind, data: built.data, ...(built.user_id !== undefined ? { user_id: built.user_id, employee_id: null } : { user_id: null }) };
    const { error } = edit.id ? await supabase.from("hr_items").update(payload).eq("id", edit.id) : await supabase.from("hr_items").insert(payload);
    if (error) return toast.error("Could not save");
    toast.success("Saved"); setEdit(null); refresh();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    const { error } = await supabase.from("hr_items").delete().eq("id", id);
    if (error) return toast.error("Could not delete");
    refresh();
  };
  const importDefaults = async () => {
    const { error } = await supabase.from("hr_items").insert(defaults!.map((d) => ({ kind, user_id: null, data: d })));
    if (error) return toast.error("Could not import"); refresh();
  };

  return (
    <Panel title={title} action={<div className="flex gap-2">
      {defaults && rows.length === 0 && <Button size="sm" variant="outline" onClick={importDefaults}>Import current list</Button>}
      <Button size="sm" onClick={() => setEdit({ d: blank() })}><Plus className="mr-1 h-4 w-4" />Add</Button></div>}>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? <Empty text={defaults ? "Employees currently see the built-in list. Import it to start editing, or add new entries." : "Nothing added yet."} /> : (
        <DataTable head={[...columns.map((c) => c.label), ""]}>
          {rows.map((r) => (
            <tr key={r.id}>
              {columns.map((c) => <td key={c.label}>{c.render(r.data, r)}</td>)}
              <td className="whitespace-nowrap text-right">
                <Button size="sm" variant="outline" onClick={() => setEdit({ id: r.id, d: { ...r.data } })}>Edit</Button>
                <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></Button>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Edit" : "Add"} · {title}</DialogTitle></DialogHeader>
          {edit && fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.type === "select" ? <select className="field" value={edit.d[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, [f.key]: e.target.value } })}><option value="">Select…</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                : f.type === "textarea" ? <textarea className="field min-h-20 py-2" value={edit.d[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, [f.key]: e.target.value } })} />
                : <input className="field" type={f.type ?? "text"} value={edit.d[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, [f.key]: e.target.value } })} />}
            </Field>
          ))}
          <Button className="w-full" onClick={save}>Save</Button>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
