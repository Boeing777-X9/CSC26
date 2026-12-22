drop policy if exists "Admins can view and manage social clicks" on public.social_clicks;

create policy "Owners can view and manage social clicks"
  on public.social_clicks
  for all
  to authenticated
  using (
    lower(nullif((select auth.jwt() ->> 'email'), '')) in (
      'mohammedfaisal.twf@gmail.com',
      'rudrapratapsinghc83@gmail.com'
    )
  )
  with check (
    lower(nullif((select auth.jwt() ->> 'email'), '')) in (
      'mohammedfaisal.twf@gmail.com',
      'rudrapratapsinghc83@gmail.com'
    )
  );
