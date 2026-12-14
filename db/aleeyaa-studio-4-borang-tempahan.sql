-- Borang tempahan (pertanyaan client) -> terus masuk Order aktif.
-- Jalankan SEKALI dalam Supabase > SQL Editor (SEBELUM PR ini di-merge).

-- 1. Butiran borang pada order
alter table public.orders add column if not exists details text check (char_length(details) <= 1200);

-- 2. Kunci pautan borang (tiada akses terus; guna RPC sahaja)
create table if not exists public.booking_form (
  id int primary key default 1 check (id = 1),
  key text not null check (char_length(key) between 32 and 64),
  created_at timestamptz not null default now()
);
alter table public.booking_form enable row level security;

-- 3. RPC untuk owner (perlu log masuk)
create or replace function public.booking_key_get()
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not_owner' using errcode = '42501'; end if;
  return (select key from public.booking_form where id = 1);
end $$;
revoke all on function public.booking_key_get() from public, anon;
grant execute on function public.booking_key_get() to authenticated;

create or replace function public.booking_key_new()
returns text language plpgsql security definer set search_path = '' as $$
declare k text := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  if not public.is_owner() then raise exception 'not_owner' using errcode = '42501'; end if;
  insert into public.booking_form (id, key) values (1, k)
    on conflict (id) do update set key = excluded.key, created_at = now();
  return k;
end $$;
revoke all on function public.booking_key_new() from public, anon;
grant execute on function public.booking_key_new() to authenticated;

-- 4. RPC untuk borang awam (anon) - perlu kunci betul
create or replace function public.booking_check(p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.booking_form where id = 1 and key = p_key);
$$;
revoke all on function public.booking_check(text) from public;
grant execute on function public.booking_check(text) to anon, authenticated;

create or replace function public.submit_booking(
  p_key text, p_name text, p_phone text, p_biz text, p_type text,
  p_users text, p_needs text, p_parts jsonb, p_hp text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_tel text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_biz text := trim(coalesce(p_biz, ''));
  v_type text := trim(coalesce(p_type, ''));
  v_users text := trim(coalesce(p_users, ''));
  v_needs text := trim(coalesce(p_needs, ''));
  v_n int;
  v_parts text;
begin
  if not exists (select 1 from public.booking_form where id = 1 and key = p_key) then raise exception 'link'; end if;
  -- honeypot: bot isi ruang tersembunyi, pura-pura berjaya tanpa simpan
  if coalesce(p_hp, '') <> '' then return jsonb_build_object('ok', true); end if;

  select count(*) into v_n from public.orders where created_at > now() - interval '1 hour';
  if v_n >= 30 then raise exception 'rate'; end if;

  if char_length(trim(coalesce(p_name, ''))) not between 2 and 60 then raise exception 'nama'; end if;
  if v_tel !~ '^01[0-9]{8,9}$' then raise exception 'telefon'; end if;
  if char_length(v_biz) not between 2 and 60 then raise exception 'bisnes'; end if;
  if char_length(v_type) not between 2 and 60 then raise exception 'jenis'; end if;
  if char_length(v_users) not between 1 and 60 then raise exception 'pengguna'; end if;
  if char_length(v_needs) not between 5 and 500 then raise exception 'keperluan'; end if;
  if jsonb_typeof(coalesce(p_parts, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_parts, '[]'::jsonb)) > 9
     or exists (select 1 from jsonb_array_elements(coalesce(p_parts, '[]'::jsonb)) e
                where jsonb_typeof(e) <> 'string' or e #>> '{}' not in ('Dashboard: ringkasan jualan, belanja dan untung', 'Order dan status order', 'Kalendar order (tarikh siap atau hantar)', 'Rekod belanja', 'Kira kos dan harga produk', 'Senarai produk', 'Rekod pelanggan', 'Laporan bulanan', 'Backup data'))
  then raise exception 'bahagian'; end if;
  select string_agg(distinct e #>> '{}', ', ') into v_parts from jsonb_array_elements(coalesce(p_parts, '[]'::jsonb)) e;

  select o.user_id into v_owner from public.owners o limit 1;
  if v_owner is null then raise exception 'owner'; end if;

  insert into public.orders (customer_name, phone, due_on, items, total, details, created_by)
  values (trim(p_name), v_tel, current_date,
          jsonb_build_array(jsonb_build_object('product', left(v_biz || ' · ' || v_type, 120), 'packs', 1, 'price', 0)),
          0,
          'Bisnes: ' || v_biz || E'\nJenis: ' || v_type || E'\nPengguna: ' || v_users || E'\nBahagian: ' || coalesce(v_parts, '-') || E'\nKeperluan: ' || v_needs,
          v_owner);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.submit_booking(text, text, text, text, text, text, text, jsonb, text) from public;
grant execute on function public.submit_booking(text, text, text, text, text, text, text, jsonb, text) to anon, authenticated;
