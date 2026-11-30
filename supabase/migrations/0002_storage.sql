-- Public bucket for profile photos and chat attachments.
-- Uploads go through the API with the service role key, so no insert policies are needed.
-- Skipped on plain Postgres (local Docker), where the storage schema does not exist.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('uploads', 'uploads', true, 10485760)
    on conflict (id) do nothing;
  end if;
end $$;
