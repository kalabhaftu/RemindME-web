-- Keep realtime subscriptions in sync with reminder records whose UI depends
-- on joined detail rows. The initial realtime migration omitted these tables.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'holiday_details'
  ) then
    execute 'alter publication supabase_realtime add table public.holiday_details';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notification_preferences'
  ) then
    execute 'alter publication supabase_realtime add table public.notification_preferences';
  end if;
end;
$$;
