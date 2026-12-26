-- Public bucket for vehicle photography; only admins can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-images', 'vehicle-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "admin reads vehicle images" on storage.objects for select to authenticated
  using (bucket_id = 'vehicle-images' and public.is_admin());
create policy "admin uploads vehicle images" on storage.objects for insert to authenticated
  with check (bucket_id = 'vehicle-images' and public.is_admin());
create policy "admin deletes vehicle images" on storage.objects for delete to authenticated
  using (bucket_id = 'vehicle-images' and public.is_admin());
