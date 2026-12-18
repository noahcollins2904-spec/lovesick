-- LOVESICK 4.2 | M002_marketplace_foundation.sql
-- DRAFT: revisar e executar manualmente no Supabase SQL Editor após backup.
-- Não contém service_role key. RLS habilitado em todas as tabelas novas.

create extension if not exists pgcrypto;

create table if not exists public.marketplace_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.marketplace_categories(id) on delete set null,
  listing_type text not null check (listing_type in ('produto','servico','grupo','divulgacao','patrocinado','esim')),
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '',
  price numeric(12,2) check (price is null or price >= 0),
  currency text not null default 'BRL',
  condition text,
  city text,
  state text,
  image_urls text[] not null default '{}',
  action_url text,
  status text not null default 'draft' check (status in ('draft','active','paused','sold','archived','under_review','removed')),
  is_sponsored boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, listing_id)
);

create table if not exists public.marketplace_comments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.marketplace_comments(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1200),
  status text not null default 'visible' check (status in ('visible','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.marketplace_listings(id) on delete set null,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  content text not null default '',
  created_at timestamptz not null default now(),
  unique(listing_id, reviewer_id)
);

create table if not exists public.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  listing_id uuid references public.marketplace_listings(id) on delete set null,
  status text not null default 'requested' check (status in ('requested','accepted','in_progress','completed','cancelled','rejected')),
  amount numeric(12,2) check (amount is null or amount >= 0),
  currency text not null default 'BRL',
  payment_status text not null default 'not_integrated' check (payment_status in ('not_integrated','pending','paid','refunded','failed')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.marketplace_listings(id) on delete cascade,
  comment_id uuid references public.marketplace_comments(id) on delete cascade,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null,
  entity_type text,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists marketplace_listings_feed_idx on public.marketplace_listings(status, published_at desc);
create index if not exists marketplace_listings_seller_idx on public.marketplace_listings(seller_id, created_at desc);
create index if not exists marketplace_comments_listing_idx on public.marketplace_comments(listing_id, created_at asc);
create index if not exists marketplace_orders_buyer_idx on public.marketplace_orders(buyer_id, created_at desc);
create index if not exists marketplace_orders_seller_idx on public.marketplace_orders(seller_id, created_at desc);
create index if not exists marketplace_notifications_user_idx on public.marketplace_notifications(user_id, created_at desc);

alter table public.marketplace_categories enable row level security;
alter table public.marketplace_listings enable row level security;
alter table public.marketplace_favorites enable row level security;
alter table public.marketplace_comments enable row level security;
alter table public.marketplace_reviews enable row level security;
alter table public.marketplace_orders enable row level security;
alter table public.marketplace_reports enable row level security;
alter table public.marketplace_notifications enable row level security;

-- Leitura pública apenas de categorias ativas e anúncios ativos.
create policy "active categories are public" on public.marketplace_categories for select using (is_active = true);
create policy "active listings are public" on public.marketplace_listings for select using (status = 'active');
create policy "sellers create own non-sponsored listings" on public.marketplace_listings for insert to authenticated with check (seller_id = auth.uid() and is_sponsored = false);
create policy "sellers update own non-sponsored listings" on public.marketplace_listings for update to authenticated using (seller_id = auth.uid() and is_sponsored = false) with check (seller_id = auth.uid() and is_sponsored = false);
create policy "sellers delete own non-sponsored listings" on public.marketplace_listings for delete to authenticated using (seller_id = auth.uid() and is_sponsored = false);
create policy "users manage own favorites" on public.marketplace_favorites for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "visible comments are public" on public.marketplace_comments for select using (status = 'visible');
create policy "authenticated users add own comments" on public.marketplace_comments for insert to authenticated with check (
  user_id = auth.uid() and exists (
    select 1 from public.marketplace_listings l where l.id = listing_id and l.status = 'active'
  )
);
create policy "authors update own comments" on public.marketplace_comments for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "authors delete own comments" on public.marketplace_comments for delete to authenticated using (user_id = auth.uid());
create policy "reviews are public" on public.marketplace_reviews for select using (true);
create policy "reviewers create verified-completion review" on public.marketplace_reviews for insert to authenticated with check (
  reviewer_id = auth.uid() and seller_id <> auth.uid() and exists (
    select 1 from public.marketplace_orders o
    where o.listing_id = marketplace_reviews.listing_id
      and o.buyer_id = auth.uid() and o.seller_id = marketplace_reviews.seller_id
      and o.status = 'completed'
  )
);
create policy "reviewers update own review" on public.marketplace_reviews for update to authenticated using (reviewer_id = auth.uid()) with check (reviewer_id = auth.uid());
create policy "buyers and sellers read own orders" on public.marketplace_orders for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "buyers create orders for active listings" on public.marketplace_orders for insert to authenticated with check (
  buyer_id = auth.uid() and buyer_id <> seller_id and exists (
    select 1 from public.marketplace_listings l
    where l.id = listing_id and l.seller_id = marketplace_orders.seller_id and l.status = 'active'
  )
);
-- Sem policy UPDATE nesta fase: mudanças de status devem ser feitas por RPC
-- validada ou backend confiável, para impedir alteração arbitrária de papéis/valores.

create policy "reporters create reports" on public.marketplace_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reporters read own reports" on public.marketplace_reports for select to authenticated using (reporter_id = auth.uid());
create policy "users read own notifications" on public.marketplace_notifications for select to authenticated using (user_id = auth.uid());
create policy "users update own notifications" on public.marketplace_notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- IMPORTANTE: transições de pedido exigem RPC/trigger/backend confiável.
-- Não há policy pública para criar categorias, moderar conteúdo ou administrar roles.
-- Pagamentos não podem ser marcados como pagos pelo cliente.
