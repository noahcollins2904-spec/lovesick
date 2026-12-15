-- LOVESICK 05 | M003_admin_messaging_dashboard_REVIEW.sql
-- MIGRAÇÃO ADITIVA. Revisar e executar manualmente no Supabase SQL Editor.
-- Não concede papel admin a ninguém. Não contém service_role key.

create table if not exists public.marketplace_conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.marketplace_listings(id) on delete set null,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint marketplace_conversations_distinct_participants check (buyer_id <> seller_id),
  constraint marketplace_conversations_unique_listing_pair unique (listing_id,buyer_id,seller_id)
);

create table if not exists public.marketplace_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.marketplace_conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_user_moderation (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null check (status in ('active','banned')) default 'active',
  reason text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists marketplace_conversations_buyer_idx on public.marketplace_conversations(buyer_id,last_message_at desc);
create index if not exists marketplace_conversations_seller_idx on public.marketplace_conversations(seller_id,last_message_at desc);
create index if not exists marketplace_messages_conversation_idx on public.marketplace_messages(conversation_id,created_at asc);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log(created_at desc);

alter table public.marketplace_conversations enable row level security;
alter table public.marketplace_messages enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.marketplace_user_moderation enable row level security;

-- Conversas só são visíveis para comprador e vendedor participantes.
drop policy if exists "participants read conversations" on public.marketplace_conversations;
create policy "participants read conversations" on public.marketplace_conversations for select to authenticated
using (buyer_id = auth.uid() or seller_id = auth.uid() or (select public.is_admin()));
drop policy if exists "buyers start conversations" on public.marketplace_conversations;
create policy "buyers start conversations" on public.marketplace_conversations for insert to authenticated
with check (buyer_id = auth.uid() and buyer_id <> seller_id and exists (
  select 1 from public.marketplace_listings l where l.id = listing_id and l.seller_id = marketplace_conversations.seller_id and l.status = 'active'
));
drop policy if exists "participants read messages" on public.marketplace_messages;
create policy "participants read messages" on public.marketplace_messages for select to authenticated
using (exists (select 1 from public.marketplace_conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid() or (select public.is_admin()))));
drop policy if exists "participants send messages" on public.marketplace_messages;
create policy "participants send messages" on public.marketplace_messages for insert to authenticated
with check (sender_id = auth.uid() and exists (select 1 from public.marketplace_conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())));
drop policy if exists "participants mark messages read" on public.marketplace_messages;
create policy "participants mark messages read" on public.marketplace_messages for update to authenticated
using (exists (select 1 from public.marketplace_conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())))
with check (exists (select 1 from public.marketplace_conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())));

-- Administração: leitura e moderação somente com a função protegida já criada em M001.
drop policy if exists "admins manage listings" on public.marketplace_listings;
create policy "admins manage listings" on public.marketplace_listings for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admins manage reports" on public.marketplace_reports;
create policy "admins manage reports" on public.marketplace_reports for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admins read audit log" on public.admin_audit_log;
create policy "admins read audit log" on public.admin_audit_log for select to authenticated
using ((select public.is_admin()));
drop policy if exists "admins write audit log" on public.admin_audit_log;
create policy "admins write audit log" on public.admin_audit_log for insert to authenticated
with check (admin_id = auth.uid() and (select public.is_admin()));

-- NOTA: o banimento real de autenticação e a exclusão de auth.users exigem Edge Function
-- com SUPABASE_SERVICE_ROLE_KEY armazenada apenas como secret no servidor.
-- Nunca colocar service_role key em HTML, JS ou no repositório.


-- Estado de moderação visível apenas à equipe administrativa.
drop policy if exists "admins manage moderation status" on public.marketplace_user_moderation;
create policy "admins manage moderation status" on public.marketplace_user_moderation for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
