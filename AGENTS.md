<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Iota HRMS
- Data is mock and lives in browser storage via `src/lib/store.ts` hooks; replace those hooks with API calls when a backend is added (keeps pages unchanged).
- Signed-in pages live under `src/routes/_authenticated/` (client-only, guarded by mock session); HR/Admin-only pages wrap content in `StaffOnly`.
- Extra TS strictness flags (index-access, exact optional, implicit returns) are disabled to keep UI code concise.

- Employee self-service lists (regularization, tickets, claims, assets, separations, applications, jobs, holidays, org-tree edits) live in the `hr_items` table (kind + jsonb data) via `useDbItems` in src/lib/store.ts, so the employee app and admin console share one source; a DB trigger limits what non-HR users may change.
