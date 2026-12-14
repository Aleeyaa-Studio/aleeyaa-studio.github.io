-- Borang website -> peti "Borang" dalam sistem owner (macam WME).
-- Jalankan SEKALI dalam Supabase > SQL Editor, SEBELUM PR ini di-merge.

-- 1. Butiran borang pada order
alter table public.orders add column if not exists details text check (char_length(details) <= 2000);

-- 2. Peti borang masuk
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 60),
  phone text not null check (char_length(phone) <= 20),
  biz text check (char_length(biz) <= 80),
  want text check (char_length(want) <= 60),
  details text check (char_length(details) <= 2000)
);
alter table public.inquiries enable row level security;
drop policy if exists "owner baca" on public.inquiries;
create policy "owner baca" on public.inquiries for select to authenticated using ((select public.is_owner()));
drop policy if exists "owner buang" on public.inquiries;
create policy "owner buang" on public.inquiries for delete to authenticated using ((select public.is_owner()));
grant select, delete on public.inquiries to authenticated;

-- 3. Hantar borang (awam). Semua medan disemak di sini.
create or replace function public.submit_inquiry(
  p_name text, p_phone text, p_biz text, p_type text, p_want text, p_pakej text,
  p_extra jsonb, p_hp text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_tel text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_x jsonb := coalesce(p_extra, '{}'::jsonb);
  v_d text := '';
  k text; lbl text; v jsonb; v_s text; v_n int;
begin
  -- honeypot: bot isi ruang tersembunyi, pura-pura berjaya tanpa simpan
  if coalesce(p_hp, '') <> '' then return jsonb_build_object('ok', true); end if;

  select count(*) into v_n from public.inquiries where created_at > now() - interval '1 hour';
  if v_n >= 20 then raise exception 'rate'; end if;
  select count(*) into v_n from public.inquiries where phone = v_tel and created_at > now() - interval '1 day';
  if v_n >= 3 then raise exception 'rate'; end if;

  if char_length(trim(coalesce(p_name, ''))) not between 2 and 60 then raise exception 'nama'; end if;
  if v_tel !~ '^01[0-9]{8,9}$' then raise exception 'telefon'; end if;
  if char_length(trim(coalesce(p_biz, ''))) not between 1 and 80 then raise exception 'bisnes'; end if;
  if char_length(coalesce(p_type, '')) > 60 or char_length(coalesce(p_want, '')) > 60
     or char_length(coalesce(p_pakej, '')) > 40 then raise exception 'pilihan'; end if;
  if jsonb_typeof(v_x) <> 'object' then raise exception 'pilihan'; end if;

  if coalesce(p_type, '') <> '' then v_d := v_d || 'Jenis bisnes: ' || p_type || E'\n'; end if;
  if coalesce(p_pakej, '') <> '' then v_d := v_d || 'Pakej: ' || p_pakej || E'\n'; end if;
  -- hanya medan yang dikenali; teks dipendekkan
  foreach k in array array['pengguna','masalah','bahagian','ada','bila','bajet','contoh','nota'] loop
    lbl := case k when 'pengguna' then 'Pengguna' when 'masalah' then 'Masalah' when 'bahagian' then 'Bahagian'
                  when 'ada' then 'Dah ada' when 'bila' then 'Bila nak siap' when 'bajet' then 'Bajet'
                  when 'contoh' then 'Contoh website' else 'Nota' end;
    v := v_x -> k;
    if v is null then continue; end if;
    if jsonb_typeof(v) = 'array' then
      if jsonb_array_length(v) > 12 then raise exception 'pilihan'; end if;
      select string_agg(left(e #>> '{}', 80), ', ') into v_s from jsonb_array_elements(v) e where jsonb_typeof(e) = 'string';
    elsif jsonb_typeof(v) = 'string' then
      v_s := left(trim(v #>> '{}'), 500);
    else raise exception 'pilihan';
    end if;
    if coalesce(v_s, '') <> '' then v_d := v_d || lbl || ': ' || v_s || E'\n'; end if;
  end loop;

  insert into public.inquiries (name, phone, biz, want, details)
  values (trim(p_name), v_tel, trim(p_biz), nullif(p_want, ''), nullif(left(rtrim(v_d, E'\n'), 2000), ''));
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.submit_inquiry(text, text, text, text, text, text, jsonb, text) from public;
grant execute on function public.submit_inquiry(text, text, text, text, text, text, jsonb, text) to anon, authenticated;

-- 4. Owner: pindah borang ke jadual Order
create or replace function public.inquiry_accept(p_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.inquiries; v_id uuid;
begin
  if not public.is_owner() then raise exception 'not_owner' using errcode = '42501'; end if;
  select * into r from public.inquiries where id = p_id for update;
  if not found then raise exception 'tiada'; end if;
  insert into public.orders (customer_name, phone, due_on, items, total, details, created_by)
  values (r.name, r.phone, current_date,
          jsonb_build_array(jsonb_build_object('product', left(coalesce(r.want, 'Pertanyaan') || ' · ' || coalesce(r.biz, ''), 120), 'packs', 1, 'price', 0)),
          0, r.details, (select auth.uid()))
  returning id into v_id;
  delete from public.inquiries where id = p_id;
  return v_id;
end $$;
revoke all on function public.inquiry_accept(uuid) from public, anon;
grant execute on function public.inquiry_accept(uuid) to authenticated;
