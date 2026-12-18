-- LOVESICK 7.1 — núcleo de produtos digitais. Revisar e aplicar no SQL Editor após backup.
create extension if not exists pgcrypto;

create table if not exists public.digital_products (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 3 and 140), slug text not null unique,
 category text not null default 'Outros', description text not null default '', product_type text not null check(product_type in ('course','ebook','membership','mentoring','other')),
 status text not null default 'draft' check(status in ('draft','active','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.digital_products add column if not exists category text not null default 'Outros';
create table if not exists public.digital_offers (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.digital_products(id) on delete cascade,
 name text not null, price_cents integer not null check(price_cents >= 0), currency char(3) not null default 'BRL',
 is_default boolean not null default false, order_bump_product_id uuid references public.digital_products(id),
 upsell_product_id uuid references public.digital_products(id), affiliate_commission_bps integer not null default 0 check(affiliate_commission_bps between 0 and 9000),
 status text not null default 'active' check(status in ('active','inactive')), created_at timestamptz not null default now()
);
create table if not exists public.digital_coupons (
 id uuid primary key default gen_random_uuid(), product_id uuid references public.digital_products(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade, code text not null, discount_type text not null check(discount_type in ('percent','fixed')),
 discount_value integer not null check(discount_value > 0), max_uses integer, used_count integer not null default 0, expires_at timestamptz,
 unique(owner_id,code)
);
create table if not exists public.digital_affiliations (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.digital_products(id) on delete cascade,
 affiliate_id uuid not null references auth.users(id) on delete cascade, commission_bps integer not null check(commission_bps between 0 and 9000),
 status text not null default 'pending' check(status in ('pending','approved','rejected','suspended')), created_at timestamptz not null default now(), unique(product_id,affiliate_id)
);
create table if not exists public.digital_orders (
 id uuid primary key default gen_random_uuid(), public_reference text not null unique default encode(gen_random_bytes(8),'hex'),
 buyer_id uuid references auth.users(id) on delete set null, buyer_name text not null, buyer_email text not null,
 status text not null default 'pending' check(status in ('pending','paid','refunded','chargeback','cancelled','abandoned')),
 payment_method text not null check(payment_method in ('pix','card','boleto','manual')), currency char(3) not null default 'BRL',
 gross_cents integer not null check(gross_cents >= 0), platform_fee_cents integer not null default 0,
 affiliate_commission_cents integer not null default 0, producer_net_cents integer not null default 0,
 affiliate_id uuid references auth.users(id) on delete set null, coupon_code text, utm jsonb not null default '{}'::jsonb,
 provider text, provider_payment_id text, paid_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.digital_order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.digital_orders(id) on delete cascade,
 product_id uuid not null references public.digital_products(id), offer_id uuid references public.digital_offers(id),
 title_snapshot text not null, unit_price_cents integer not null check(unit_price_cents >= 0), quantity integer not null default 1 check(quantity > 0)
);
create table if not exists public.digital_memberships (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid not null references public.digital_products(id) on delete cascade, order_id uuid references public.digital_orders(id) on delete set null,
 status text not null default 'active' check(status in ('active','revoked','expired')), progress numeric(5,2) not null default 0 check(progress between 0 and 100),
 granted_at timestamptz not null default now(), unique(student_id,product_id,order_id)
);
create table if not exists public.digital_withdrawals (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 amount_cents integer not null check(amount_cents > 0), status text not null default 'requested' check(status in ('requested','approved','rejected','paid')),
 pix_key text, reviewed_by uuid references auth.users(id), reviewed_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.digital_webhook_events (
 id uuid primary key default gen_random_uuid(), provider text not null, event_id text not null, event_type text not null,
 order_id uuid references public.digital_orders(id) on delete set null, payload jsonb not null default '{}'::jsonb,
 processed_at timestamptz, created_at timestamptz not null default now(), unique(provider,event_id)
);

create index if not exists digital_products_owner_idx on public.digital_products(owner_id,created_at desc);
create index if not exists digital_orders_buyer_idx on public.digital_orders(buyer_id,created_at desc);
create index if not exists digital_orders_status_idx on public.digital_orders(status,created_at desc);
create index if not exists digital_memberships_student_idx on public.digital_memberships(student_id,status);

alter table public.digital_products enable row level security;
alter table public.digital_offers enable row level security;
alter table public.digital_coupons enable row level security;
alter table public.digital_affiliations enable row level security;
alter table public.digital_orders enable row level security;
alter table public.digital_order_items enable row level security;
alter table public.digital_memberships enable row level security;
alter table public.digital_withdrawals enable row level security;
alter table public.digital_webhook_events enable row level security;

drop policy if exists digital_products_owner_all on public.digital_products;
create policy digital_products_owner_all on public.digital_products for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists digital_products_public_active on public.digital_products;
create policy digital_products_public_active on public.digital_products for select to anon,authenticated using(status='active');
drop policy if exists digital_offers_public_active on public.digital_offers;
create policy digital_offers_public_active on public.digital_offers for select to anon,authenticated using(status='active' and exists(select 1 from public.digital_products p where p.id=product_id and p.status='active'));
drop policy if exists digital_offers_owner_all on public.digital_offers;
create policy digital_offers_owner_all on public.digital_offers for all to authenticated using(exists(select 1 from public.digital_products p where p.id=product_id and p.owner_id=auth.uid())) with check(exists(select 1 from public.digital_products p where p.id=product_id and p.owner_id=auth.uid()));
drop policy if exists digital_coupons_owner_all on public.digital_coupons;
create policy digital_coupons_owner_all on public.digital_coupons for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists digital_affiliations_parties_read on public.digital_affiliations;
create policy digital_affiliations_parties_read on public.digital_affiliations for select to authenticated using(affiliate_id=auth.uid() or exists(select 1 from public.digital_products p where p.id=product_id and p.owner_id=auth.uid()));
drop policy if exists digital_affiliations_affiliate_request on public.digital_affiliations;
create policy digital_affiliations_affiliate_request on public.digital_affiliations for insert to authenticated with check(affiliate_id=auth.uid());
drop policy if exists digital_orders_parties_read on public.digital_orders;
create policy digital_orders_parties_read on public.digital_orders for select to authenticated using(buyer_id=auth.uid() or exists(select 1 from public.digital_order_items i join public.digital_products p on p.id=i.product_id where i.order_id=id and p.owner_id=auth.uid()));
drop policy if exists digital_order_items_parties_read on public.digital_order_items;
create policy digital_order_items_parties_read on public.digital_order_items for select to authenticated using(exists(select 1 from public.digital_orders o where o.id=order_id and o.buyer_id=auth.uid()) or exists(select 1 from public.digital_products p where p.id=product_id and p.owner_id=auth.uid()));
drop policy if exists digital_memberships_student_read on public.digital_memberships;
create policy digital_memberships_student_read on public.digital_memberships for select to authenticated using(student_id=auth.uid());
drop policy if exists digital_memberships_student_update on public.digital_memberships;
create policy digital_memberships_student_update on public.digital_memberships for update to authenticated using(student_id=auth.uid()) with check(student_id=auth.uid());
drop policy if exists digital_withdrawals_owner_read_insert on public.digital_withdrawals;
create policy digital_withdrawals_owner_read_insert on public.digital_withdrawals for select to authenticated using(user_id=auth.uid());
create policy digital_withdrawals_owner_insert on public.digital_withdrawals for insert to authenticated with check(user_id=auth.uid());
-- Webhook events são service-role only; não criar policies para anon/authenticated.
revoke all on public.digital_webhook_events from anon, authenticated;
grant select on public.digital_products, public.digital_offers to anon, authenticated;
grant insert,update,delete on public.digital_products, public.digital_offers, public.digital_coupons to authenticated;
grant select,insert on public.digital_affiliations to authenticated;
grant select on public.digital_orders, public.digital_order_items, public.digital_memberships, public.digital_withdrawals to authenticated;
grant update on public.digital_memberships to authenticated;
grant insert on public.digital_withdrawals to authenticated;
