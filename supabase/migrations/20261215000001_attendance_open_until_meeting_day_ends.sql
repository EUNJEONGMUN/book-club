-- Members can change their own attendance until the meeting day ends in Korea, not just until it starts.
ALTER POLICY attendance_insert ON public.attendances WITH CHECK (
  public.is_member() AND (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.meetings m WHERE m.id = meeting_id
        AND (m.created_by = (SELECT auth.uid())
          OR (user_id = (SELECT auth.uid()) AND m.scheduled_at >= date_trunc('day', now(), 'Asia/Seoul')))
    )
  )
);
ALTER POLICY attendance_update ON public.attendances USING (
  public.is_member() AND (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.meetings m WHERE m.id = meeting_id
        AND (m.created_by = (SELECT auth.uid())
          OR (user_id = (SELECT auth.uid()) AND m.scheduled_at >= date_trunc('day', now(), 'Asia/Seoul')))
    )
  )
);
