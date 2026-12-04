-- Dapur Frozen Izzati: database untung rugi (owner sahaja)
-- Jalankan SEKALI dalam Supabase > SQL Editor.
-- Tiada password atau kunci rahsia dalam fail ini.
--
-- Keselamatan:
--  * RLS dihidupkan pada semua jadual.
--  * Pengguna tanpa log masuk (anon) tiada akses langsung.
--  * Pengguna yang log masuk hanya boleh baca/tulis jika user id mereka
--    ada dalam jadual `owners`. Orang lain yang sempat daftar tetap tak nampak apa-apa.

-- 1. Senarai owner yang dibenarkan -----------------------------------------
create table if not exists public.owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.owners enable row level security;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.owners o where o.user_id = (select auth.uid()));
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

drop policy if exists "owner baca diri sendiri" on public.owners;
create policy "owner baca diri sendiri" on public.owners
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 2. Jualan -----------------------------------------------------------------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  sold_on date not null default current_date,
  product text not null check (product in ('Karipap Frozen', 'Sardin Roll Frozen')),
  packs integer not null check (packs > 0 and packs <= 1000),
  price_per_pack numeric(10,2) not null check (price_per_pack >= 0 and price_per_pack <= 10000),
  method text not null default 'COD' check (method in ('COD', 'Ambil sendiri')),
  note text check (char_length(note) <= 120),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.sales enable row level security;

-- 3. Belanja (kos bahan, pembungkusan, dll.) --------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category text not null check (category in ('Bahan mentah', 'Pembungkusan', 'Minyak & gas', 'Pengangkutan', 'Lain-lain')),
  amount numeric(10,2) not null check (amount > 0 and amount <= 100000),
  note text check (char_length(note) <= 120),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.expenses enable row level security;

-- 4. Polisi: owner sahaja ---------------------------------------------------
drop policy if exists "owner sahaja" on public.sales;
create policy "owner sahaja" on public.sales
  for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

drop policy if exists "owner sahaja" on public.expenses;
create policy "owner sahaja" on public.expenses
  for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

-- 5. Akses API: tiada untuk anon, terhad untuk authenticated ---------------
revoke all on public.owners, public.sales, public.expenses from anon, public;
grant select on public.owners to authenticated;
grant select, insert, update, delete on public.sales, public.expenses to authenticated;

-- 6. Indeks untuk laporan ikut tarikh ---------------------------------------
create index if not exists sales_sold_on_idx on public.sales (sold_on);
create index if not exists expenses_spent_on_idx on public.expenses (spent_on);

-- ---------------------------------------------------------------------------
-- LANGKAH BERASINGAN (jangan simpan dalam repo):
-- Selepas owner dijemput di Authentication > Users, jalankan:
--
--   insert into public.owners (user_id)
--   select id from auth.users where email = 'EMEL_OWNER_DI_SINI';
-- ---------------------------------------------------------------------------
