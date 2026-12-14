-- Borang tempahan pelanggan -> terus masuk Order aktif.
-- Jalankan SEKALI dalam Supabase > SQL Editor (SEBELUM PR ini di-merge).

-- 1. Alamat penghantaran pada order
alter table public.orders add column if not exists address text check (char_length(address) <= 200);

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
create or replace function public.booking_products(p_key text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.booking_form where id = 1 and key = p_key) then
    return null;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'unit', p.unit, 'price', p.price) order by p.name), '[]'::jsonb)
          from public.products p where p.active);
end $$;
revoke all on function public.booking_products(text) from public;
grant execute on function public.booking_products(text) to anon, authenticated;

create or replace function public.submit_booking(
  p_key text, p_name text, p_phone text, p_addr text, p_due date,
  p_method text, p_items jsonb, p_note text, p_hp text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_tel text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_items jsonb := '[]'::jsonb;
  v_total numeric := 0;
  it jsonb; v_name text; v_qty text; v_price numeric; v_n int;
begin
  if not exists (select 1 from public.booking_form where id = 1 and key = p_key) then raise exception 'link'; end if;
  -- honeypot: bot isi ruang tersembunyi, pura-pura berjaya tanpa simpan
  if coalesce(p_hp, '') <> '' then return jsonb_build_object('ok', true); end if;

  select count(*) into v_n from public.orders where created_at > now() - interval '1 hour';
  if v_n >= 30 then raise exception 'rate'; end if;

  if char_length(trim(coalesce(p_name, ''))) not between 2 and 60 then raise exception 'nama'; end if;
  if v_tel !~ '^01[0-9]{8,9}$' then raise exception 'telefon'; end if;
  if char_length(trim(coalesce(p_addr, ''))) not between 5 and 200 then raise exception 'alamat'; end if;
  if p_due is null or p_due < current_date or p_due > current_date + 60 then raise exception 'tarikh'; end if;
  if p_method not in ('COD', 'Ambil sendiri') then raise exception 'kaedah'; end if;
  if char_length(coalesce(p_note, '')) > 160 then raise exception 'nota'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'item'; end if;

  for it in select value from jsonb_array_elements(p_items) loop
    v_name := it ->> 'product';
    v_qty := it ->> 'qty';
    if v_qty !~ '^[0-9]{1,2}$' or v_qty::int not between 1 and 20 then raise exception 'item'; end if;
    select p.price into v_price from public.products p where p.name = v_name and p.active;
    if v_price is null then raise exception 'item'; end if;   -- harga dikira di pelayan, bukan dari borang
    v_total := v_total + v_price * v_qty::int;
    v_items := v_items || jsonb_build_array(jsonb_build_object('product', v_name, 'packs', v_qty::int, 'price', v_price));
  end loop;

  select o.user_id into v_owner from public.owners o limit 1;
  if v_owner is null then raise exception 'owner'; end if;

  insert into public.orders (customer_name, phone, address, due_on, method, items, total, note, created_by)
  values (trim(p_name), v_tel, trim(p_addr), p_due, p_method, v_items, v_total,
          nullif(trim(coalesce(p_note, '')), ''), v_owner);
  return jsonb_build_object('ok', true, 'total', v_total);
end $$;
revoke all on function public.submit_booking(text, text, text, text, date, text, jsonb, text, text) from public;
grant execute on function public.submit_booking(text, text, text, text, date, text, jsonb, text, text) to anon, authenticated;
