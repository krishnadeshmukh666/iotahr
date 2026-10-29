# Admin Dashboard build roadmap

## Biometric attendance
- [ ] Add unique employee device IDs and protected raw punch storage
- [ ] Add secure IST ingestion and repeat-safe daily calculation
- [ ] Add HR mapping, unmatched IDs, sync status and conflict flags
- [ ] Show real own attendance and remove manual dashboard punches
- [ ] Test rules and flows; configure shared secret and office device sender

- [x] Enable Lovable Cloud
- [x] Auth config: email auth on, public sign-up off, HIBP password check on, current password required for changes
- [x] DB schema migration: roles, profiles, employees, attendance, leave, payroll, HR requests, announcements, settings, audit log, login lockout + RLS + grants + has_role
- [x] Private storage buckets (documents, payslips, policies) + storage RLS
- [x] Admin auth pages: /admin/login, forgot/reset password, password strength, lockout, 30-min inactivity logout, optional TOTP
- [x] /admin route guard + 403 page + one-time Super Admin bootstrap
- [x] Server functions with role re-checks (invite user, role changes, payroll finalize/lock, bootstrap)
- [x] Admin modules: dashboard, employees, attendance, leave, payroll, HR services, announcements, settings, audit log
- [x] Security scan — 6 findings, all intentional (company-wide read-only data for signed-in staff)
- [ ] User action: create first account (More → Users → Add user), sign in at /admin/login, click "Become the first Super Admin"
