-- Tambah kolum emel (pilihan) pada order.
-- Jalankan SEKALI dalam Supabase > SQL Editor.
alter table public.orders add column if not exists email text check (char_length(email) <= 120);
