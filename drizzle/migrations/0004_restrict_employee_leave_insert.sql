DROP POLICY IF EXISTS "Employees apply leave" ON public.leave_requests;
CREATE POLICY "Employees apply leave" ON public.leave_requests FOR INSERT TO authenticated
WITH CHECK (
  (
    EXISTS (SELECT 1 FROM public.employees e WHERE e.id = leave_requests.employee_id AND e.user_id = auth.uid())
    AND status = 'pending'
    AND decided_by IS NULL
    AND approver_comment IS NULL
    AND to_date >= from_date
    AND days > 0
    AND days <= (to_date - from_date + 1)
  )
  OR public.has_role(auth.uid(), 'super_admin'::app_role)
  OR public.has_role(auth.uid(), 'hr_admin'::app_role)
);