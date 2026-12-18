-- ROLLBACK bahagian 7 (Learning Room). Jalankan hanya jika mahu buang ciri ini sepenuhnya.
-- Langkah 1 (dashboard): Storage > learn-private > padam semua fail, kemudian padam bucket.
--   (Supabase tak benarkan padam fail storage terus melalui SQL.)
-- Langkah 2: jalankan SQL di bawah dalam SQL Editor.

drop trigger if exists learn_order_guard on public.orders;
drop function if exists public.learn_order_guard();
drop function if exists public.learn_grant(uuid, uuid, boolean);
drop function if exists public.learn_revoke(uuid);
drop function if exists public.learn_catalog();
drop policy if exists "owner urus learn" on storage.objects;
drop table if exists public.learn_access;
drop table if exists public.learn_products;

-- Pulihkan complete_order asal (tolak stok untuk semua produk)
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

-- Pulihkan pilihan method asal (order Digital ditukar ke COD dahulu)
update public.orders set method = 'COD' where method = 'Digital';
alter table public.orders drop constraint if exists orders_method_check;
alter table public.orders add constraint orders_method_check check (method in ('COD', 'Ambil sendiri'));
update public.sales set method = 'COD' where method = 'Digital';
alter table public.sales drop constraint if exists sales_method_check;
alter table public.sales add constraint sales_method_check check (method in ('COD', 'Ambil sendiri'));
