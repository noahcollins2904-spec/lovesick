-- LOVESICK 07.7 | M006_seller_dashboard_realtime.sql
-- Aplicar após M002 e M003. Migração aditiva; não remove dados nem políticas existentes.

-- O vendedor precisa conseguir consultar também os próprios rascunhos e anúncios pausados.
drop policy if exists "sellers read own listings" on public.marketplace_listings;
create policy "sellers read own listings" on public.marketplace_listings
for select to authenticated
using (seller_id = auth.uid());

-- Contagem agregada de favoritos dos anúncios do próprio vendedor, sem expor IDs de compradores.
create or replace function public.seller_favorite_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint
  from public.marketplace_favorites f
  join public.marketplace_listings l on l.id = f.listing_id
  where l.seller_id = auth.uid();
$$;
revoke all on function public.seller_favorite_count() from public;
grant execute on function public.seller_favorite_count() to authenticated;

-- Habilita eventos Realtime quando a publicação padrão do Supabase existir.
-- Se uma tabela ainda não existir (por exemplo, M003 não aplicada), ela é ignorada.
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['marketplace_listings','marketplace_favorites','marketplace_conversations','marketplace_messages'] loop
      if to_regclass('public.' || t) is not null
         and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
