-- Aleeyaa Studio, bahagian 5: rekod bayaran separuh (deposit) pada Order.
-- Jalankan sekali dalam Supabase > SQL Editor. Selamat dijalankan berulang kali.
-- Hanya tambah satu lajur. Polisi owner sahaja dan akses anon tidak berubah.

alter table public.orders
  add column if not exists paid_amount numeric(10,2) not null default 0
  check (paid_amount >= 0 and paid_amount <= 100000);

comment on column public.orders.paid_amount is 'Jumlah yang sudah dibayar (deposit atau separuh). Jika paid = true, dianggap bayar penuh.';
