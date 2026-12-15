-- LOVESICK 07 — publicação de anúncios e Supabase Storage
-- PRÉ-REQUISITO: M002_marketplace_foundation_REVIEW.sql revisada e aplicada.
-- Faça backup e valide o schema do projeto antes de executar.

-- Permite ao vendedor consultar seus próprios rascunhos/anúncios pausados.
-- A política pública de leitura de anúncios ativos de M002 continua válida.
drop policy if exists "sellers read own listings" on public.marketplace_listings;
create policy "sellers read own listings"
  on public.marketplace_listings for select to authenticated
  using (seller_id = auth.uid());

-- Bucket público para imagens de anúncios. A leitura é pública; escrita e
-- remoção são limitadas à pasta cujo primeiro segmento é auth.uid().
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "listing images are publicly readable" on storage.objects;
create policy "listing images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'listing-images');

drop policy if exists "users upload listing images to own folder" on storage.objects;
create policy "users upload listing images to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users update own listing images" on storage.objects;
create policy "users update own listing images"
  on storage.objects for update to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users delete own listing images" on storage.objects;
create policy "users delete own listing images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);


-- Atualiza last_message_at no servidor após cada mensagem inserida.
-- O cliente não precisa de uma política ampla de UPDATE em conversas.
create or replace function public.lovesick_touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.marketplace_conversations
     set last_message_at = new.created_at
   where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists marketplace_message_touch_conversation on public.marketplace_messages;
create trigger marketplace_message_touch_conversation
after insert on public.marketplace_messages
for each row execute function public.lovesick_touch_conversation();
