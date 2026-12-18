-- Aleeyaa Studio, bahagian 7: produk digital + Learning Room (Made by Curiosity).
-- Jalankan SEKALI dalam Supabase (projek lxcwvczerbgasufuwqzw) > SQL Editor, selepas backup.
-- Selamat dijalankan berulang kali. Data sedia ada tidak diubah.
-- Rollback: db/aleeyaa-studio-7-rollback.sql
--
-- Prinsip:
-- * Pembeli tiada akaun. Akses = link peribadi bertoken (192-bit). Hanya HASH token disimpan.
-- * Token hanya dikeluarkan oleh owner (learn_grant) untuk order yang DAH DIBAYAR PENUH.
-- * Fail berbayar dalam bucket PERIBADI; hanya fungsi Edge learn-room (service_role) buat signed URL.
-- * Prompt berbayar disimpan dalam jadual peribadi; anon tak boleh baca.
-- * Prompt / PDF sebenar TIDAK dimasukkan dalam fail ini (repo awam).

-- 1. Order digital ------------------------------------------------------------
alter table public.orders drop constraint if exists orders_method_check;
alter table public.orders add constraint orders_method_check
  check (method in ('COD', 'Ambil sendiri', 'Digital'));
-- complete_order salin method order ke Jualan, jadi Jualan juga mesti terima 'Digital'
alter table public.sales drop constraint if exists sales_method_check;
alter table public.sales add constraint sales_method_check
  check (method in ('COD', 'Ambil sendiri', 'Digital'));

-- 2. Produk digital (satu baris = satu ebook; dipaut ke produk sedia ada) ------
create table if not exists public.learn_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  product_id uuid not null unique references public.products (id) on delete restrict,
  collection text check (char_length(collection) <= 60),
  title text not null check (char_length(title) between 1 and 80),
  subtitle text check (char_length(subtitle) <= 120),
  edition text check (char_length(edition) <= 80),
  blurb text check (char_length(blurb) <= 600),
  includes text check (char_length(includes) <= 600),       -- satu item setiap baris
  note text check (char_length(note) <= 400),               -- nota had (jujur) untuk pembeli
  cover_url text check (char_length(cover_url) <= 200),     -- gambar awam sahaja
  pdf_path text check (char_length(pdf_path) <= 200),       -- laluan dalam bucket learn-private
  video_path text check (char_length(video_path) <= 200),   -- laluan dalam bucket learn-private
  prompt text check (char_length(prompt) <= 20000),         -- berbayar, peribadi
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.learn_products enable row level security;
drop policy if exists "owner sahaja" on public.learn_products;
create policy "owner sahaja" on public.learn_products for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
grant select, insert, update, delete on public.learn_products to authenticated;
grant select on public.learn_products to service_role;

-- 3. Akses pembeli --------------------------------------------------------------
create table if not exists public.learn_access (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  learn_product_id uuid not null references public.learn_products (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'aktif' check (status in ('aktif', 'ditarik')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz,
  use_count integer not null default 0,
  unique (order_id, learn_product_id)                       -- beri akses dua kali = tiada rekod berganda
);
alter table public.learn_access enable row level security;
drop policy if exists "owner baca" on public.learn_access;
create policy "owner baca" on public.learn_access for select to authenticated
  using ((select public.is_owner()));
grant select on public.learn_access to authenticated;      -- tulis hanya melalui fungsi di bawah
grant select, update on public.learn_access to service_role;
-- Fungsi Edge (service_role) perlu baca status bayaran order. Projek ini tak beri kebenaran ini secara automatik.
grant select on public.orders to service_role;

-- 4. Owner: beri akses (atau buat link baru) ------------------------------------
create or replace function public.learn_grant(p_order uuid, p_lp uuid, p_rotate boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; lp public.learn_products; v_name text; v_tok text; v_ex public.learn_access;
begin
  if not public.is_owner() then raise exception 'not_owner' using errcode = '42501'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'order_tiada'; end if;
  if o.status = 'Batal' or not o.paid then raise exception 'belum_bayar'; end if;
  select * into lp from public.learn_products where id = p_lp;
  if not found then raise exception 'produk_tiada'; end if;
  select name into v_name from public.products where id = lp.product_id;
  if not exists (select 1 from jsonb_array_elements(o.items) it where it ->> 'product' = v_name) then
    raise exception 'bukan_dalam_order';
  end if;
  select * into v_ex from public.learn_access where order_id = p_order and learn_product_id = p_lp for update;
  if found and v_ex.status = 'aktif' and not p_rotate then raise exception 'dah_aktif'; end if;
  v_tok := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');   -- 32 aksara
  insert into public.learn_access (order_id, learn_product_id, token_hash)
  values (p_order, p_lp, encode(extensions.digest(v_tok, 'sha256'), 'hex'))
  on conflict (order_id, learn_product_id) do update
    set token_hash = excluded.token_hash, status = 'aktif', revoked_at = null,
        created_at = now(), last_used_at = null, use_count = 0;
  return v_tok;                                             -- dipulangkan SEKALI sahaja
end $$;
revoke all on function public.learn_grant(uuid, uuid, boolean) from public, anon;
grant execute on function public.learn_grant(uuid, uuid, boolean) to authenticated;

-- 5. Owner: tarik akses --------------------------------------------------------
create or replace function public.learn_revoke(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not_owner' using errcode = '42501'; end if;
  update public.learn_access set status = 'ditarik', revoked_at = now() where id = p_id and status = 'aktif';
end $$;
revoke all on function public.learn_revoke(uuid) from public, anon;
grant execute on function public.learn_revoke(uuid) to authenticated;

-- 6. Order Batal / belum bayar -> akses ditarik automatik ----------------------
create or replace function public.learn_order_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'Batal' or not new.paid then
    update public.learn_access set status = 'ditarik', revoked_at = now()
    where order_id = new.id and status = 'aktif';
  end if;
  return new;
end $$;
revoke all on function public.learn_order_guard() from public, anon, authenticated;
drop trigger if exists learn_order_guard on public.orders;
create trigger learn_order_guard after update of status, paid on public.orders
  for each row execute function public.learn_order_guard();

-- 7. Katalog awam (maklumat jualan sahaja, tiada prompt / laluan fail) ---------
create or replace function public.learn_catalog()
returns table (slug text, collection text, title text, subtitle text, edition text,
               blurb text, includes text, note text, cover_url text, price numeric)
language sql stable security definer set search_path = '' as $$
  select lp.slug, lp.collection, lp.title, lp.subtitle, lp.edition,
         lp.blurb, lp.includes, lp.note, lp.cover_url, p.price
  from public.learn_products lp join public.products p on p.id = lp.product_id
  where lp.published and p.active
  order by lp.created_at
$$;
revoke all on function public.learn_catalog() from public;
grant execute on function public.learn_catalog() to anon, authenticated;

-- 8. Stok: produk digital tak tolak stok (jualan kekal sama) --------------------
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
      from public.products p
      where p.name = it->>'product'
        and not exists (select 1 from public.learn_products lp where lp.product_id = p.id);
    end loop;
  end if;
  update public.orders set status = 'Selesai', sales_done = true where id = p_id;
end;
$$;
revoke all on function public.complete_order(uuid) from public, anon;
grant execute on function public.complete_order(uuid) to authenticated;

-- 9. Storage peribadi untuk PDF dan video --------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('learn-private', 'learn-private', false, 52428800, array['application/pdf', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = 52428800,
  allowed_mime_types = array['application/pdf', 'video/mp4', 'video/quicktime'];
drop policy if exists "owner urus learn" on storage.objects;
create policy "owner urus learn" on storage.objects for all to authenticated
  using (bucket_id = 'learn-private' and (select public.is_owner()))
  with check (bucket_id = 'learn-private' and (select public.is_owner()));
-- Tiada polisi untuk anon: fail hanya boleh dibuka melalui signed URL dari fungsi Edge.
