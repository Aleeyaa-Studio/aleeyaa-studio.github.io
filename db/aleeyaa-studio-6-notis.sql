-- Aleeyaa Studio, bahagian 6: notis telefon bila borang baru masuk.
-- Jalankan sekali dalam Supabase (projek lxcwvczerbgasufuwqzw) > SQL Editor.
-- Selamat dijalankan berulang kali. Hanya owner boleh urus langganan notis.

create extension if not exists pg_net;

create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "owner urus notis" on public.push_subs;
create policy "owner urus notis" on public.push_subs for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
grant select, insert, update, delete on public.push_subs to authenticated;

-- Bila borang masuk, panggil fungsi Edge push-borang (tanpa kunci rahsia dalam pangkalan data).
create or replace function public.push_borang() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://lxcwvczerbgasufuwqzw.supabase.co/functions/v1/push-borang',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('id', new.id)
  );
  return new;
end $$;

drop trigger if exists push_borang on public.inquiries;
create trigger push_borang after insert on public.inquiries
  for each row execute function public.push_borang();
