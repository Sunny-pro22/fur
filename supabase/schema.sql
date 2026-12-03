create extension if not exists "pgcrypto";

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category      text not null,
  price_inr     integer not null check (price_inr >= 0),
  image_url     text not null,
  tag           text,
  description   text,
  in_stock      boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.works (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  client           text,
  category         text not null,
  description      text,
  cover_image_url  text not null,
  gallery_urls     text[] not null default '{}',
  completed_on     date,
  featured         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists trg_products_touch on public.products;
create trigger trg_products_touch before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists trg_works_touch on public.works;
create trigger trg_works_touch before update on public.works
for each row execute function public.touch_updated_at();

alter table public.products enable row level security;
alter table public.works    enable row level security;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "works_public_read" on public.works;
create policy "works_public_read"
  on public.works for select
  to anon, authenticated
  using (true);

drop policy if exists "works_admin_write" on public.works;
create policy "works_admin_write"
  on public.works for all
  to authenticated
  using (true)
  with check (true);

grant select on table public.products to anon;
grant select, insert, update, delete on table public.products to authenticated;
grant select on table public.works to anon;
grant select, insert, update, delete on table public.works to authenticated;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects for update
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');
