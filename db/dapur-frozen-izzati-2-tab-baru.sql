-- Dapur Frozen Izzati: bahagian 2 — Menu, Pelanggan, Order, Stok, Kira Kos
-- Jalankan SEKALI dalam Supabase > SQL Editor, SELEPAS fail dapur-frozen-izzati.sql.
-- Selamat dijalankan semula (guna "if not exists" / "or replace").
-- Tiada password atau kunci rahsia dalam fail ini.
--
-- Keselamatan sama macam bahagian 1:
--  * RLS hidup pada semua jadual baru; hanya owner (jadual `owners`) boleh baca/tulis.
--  * anon tiada akses langsung.

-- 1. Menu (produk) ---------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  unit text check (char_length(unit) <= 40),                 -- cth. "10 biji sepek"
  price numeric(10,2) not null default 0 check (price >= 0 and price <= 10000),
  active boolean not null default true,
  batch_packs integer check (batch_packs > 0 and batch_packs <= 10000),   -- Kira Kos: 1 adunan = berapa pek
  cost_items jsonb not null default '[]'::jsonb
    check (jsonb_typeof(cost_items) = 'array' and jsonb_array_length(cost_items) <= 40),
  cost_per_pack numeric(10,2) check (cost_per_pack >= 0 and cost_per_pack <= 10000),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;

-- 2. Pelanggan --------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  phone text check (char_length(phone) <= 20),
  address text check (char_length(address) <= 160),
  note text check (char_length(note) <= 120),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.customers enable row level security;

-- 3. Order ------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 60),
  phone text check (char_length(phone) <= 20),
  order_on date not null default current_date,
  due_on date not null,                                       -- tarikh hantar / ambil
  method text not null default 'COD' check (method in ('COD', 'Ambil sendiri')),
  status text not null default 'Baru' check (status in ('Baru', 'Dalam proses', 'Siap', 'Selesai', 'Batal')),
  paid boolean not null default false,
  items jsonb not null
    check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 20),
  total numeric(10,2) not null check (total >= 0 and total <= 100000),
  note text check (char_length(note) <= 160),
  sales_done boolean not null default false,                  -- dah masuk ke Jualan?
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;

-- 4. Stok (keluar masuk) ----------------------------------------------------
create table if not exists public.stock_moves (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  moved_on date not null default current_date,
  qty integer not null check (qty <> 0 and qty between -10000 and 10000),
  reason text not null check (reason in ('Buat', 'Jual', 'Rosak', 'Pelarasan')),
  note text check (char_length(note) <= 120),
  order_id uuid references public.orders (id) on delete set null,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.stock_moves enable row level security;

-- 5. Jualan: benarkan nama produk dari Menu + pautan ke order --------------
alter table public.sales drop constraint if exists sales_product_check;
alter table public.sales drop constraint if exists sales_product_len;
alter table public.sales add constraint sales_product_len check (char_length(product) between 1 and 60);
alter table public.sales add column if not exists order_id uuid references public.orders (id) on delete set null;

-- 6. Polisi: owner sahaja ---------------------------------------------------
drop policy if exists "owner sahaja" on public.products;
create policy "owner sahaja" on public.products for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "owner sahaja" on public.customers;
create policy "owner sahaja" on public.customers for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "owner sahaja" on public.orders;
create policy "owner sahaja" on public.orders for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "owner sahaja" on public.stock_moves;
create policy "owner sahaja" on public.stock_moves for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

revoke all on public.products, public.customers, public.orders, public.stock_moves from anon, public;
grant select, insert, update, delete on public.products, public.customers, public.orders, public.stock_moves to authenticated;

-- 7. Order selesai → masuk Jualan + tolak Stok (sekali gus) -----------------
-- security invoker: RLS tetap terpakai, jadi hanya owner boleh guna.
create or replace function public.complete_order(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  o public.orders;
  it jsonb;
begin
  if not (select public.is_owner()) then
    raise exception 'bukan owner' using errcode = '42501';
  end if;
  select * into o from public.orders where id = p_id for update;
  if not found then
    raise exception 'order tiada' using errcode = 'P0002';
  end if;
  if not o.sales_done then
    for it in select * from jsonb_array_elements(o.items) loop
      insert into public.sales (sold_on, product, packs, price_per_pack, method, note, order_id)
      values (o.due_on, it->>'product', (it->>'packs')::int, (it->>'price')::numeric, o.method, left(o.customer_name, 120), o.id);
      insert into public.stock_moves (product_id, moved_on, qty, reason, order_id)
      select p.id, o.due_on, -((it->>'packs')::int), 'Jual', o.id
      from public.products p where p.name = it->>'product';
    end loop;
  end if;
  update public.orders set status = 'Selesai', sales_done = true where id = p_id;
end;
$$;
revoke all on function public.complete_order(uuid) from public, anon;
grant execute on function public.complete_order(uuid) to authenticated;

-- 8. Indeks ------------------------------------------------------------------
create index if not exists orders_due_on_idx on public.orders (due_on);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists stock_moves_product_idx on public.stock_moves (product_id);
create index if not exists sales_order_idx on public.sales (order_id);
