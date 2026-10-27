
-- documents: HR staff manage, owner employee reads own folder
create policy "HR manage documents" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')))
  with check (bucket_id = 'documents' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')));
create policy "Employee reads own documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and exists (
    select 1 from public.employees e where e.user_id = auth.uid() and (storage.foldername(name))[1] = e.id::text
  ));

-- payslips: payroll staff manage, owner reads own folder
create policy "Payroll manage payslips" on storage.objects for all to authenticated
  using (bucket_id = 'payslips' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin')))
  with check (bucket_id = 'payslips' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'payroll_admin')));
create policy "Employee reads own payslips" on storage.objects for select to authenticated
  using (bucket_id = 'payslips' and exists (
    select 1 from public.employees e where e.user_id = auth.uid() and (storage.foldername(name))[1] = e.id::text
  ));

-- policies: HR manage, all authenticated read
create policy "HR manage policies bucket" on storage.objects for all to authenticated
  using (bucket_id = 'policies' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')))
  with check (bucket_id = 'policies' and (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'hr_admin')));
create policy "Authenticated read policies" on storage.objects for select to authenticated
  using (bucket_id = 'policies');
