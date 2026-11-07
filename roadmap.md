# Admin Dashboard build roadmap

- [x] Enable Lovable Cloud
- [x] Auth config: email auth on, public sign-up off, HIBP password check on, current password required for changes
- [x] DB schema migration: roles, profiles, employees, attendance, leave, payroll, HR requests, announcements, settings, audit log, login lockout + RLS + grants + has_role
- [x] Private storage buckets (documents, payslips, policies) + storage RLS
- [x] Admin auth pages: /admin/login, forgot/reset password, password strength, lockout, 30-min inactivity logout, optional TOTP
- [x] /admin route guard + 403 page + one-time Super Admin bootstrap
- [x] Server functions with role re-checks (invite user, role changes, payroll finalize/lock, bootstrap)
- [x] Admin modules: dashboard, employees, attendance, leave, payroll, HR services, announcements, settings, audit log
- [x] Biometric attendance removed at user's request
- [ ] User action: create first account (More → Users → Add user), sign in at /admin/login, click "Become the first Super Admin"
- [x] Admin can change position/manager from the organization tree
