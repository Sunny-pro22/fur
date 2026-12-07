-- ============================================================================
-- KJL Furniture — Business Management Upgrade Migration (Idempotent)
-- Adds furniture_categories, project_categories, product_images,
-- product_price_history, inventory/SKU/discount fields, project lifecycle
-- statuses, enquiry project linkage, promo banner settings, and safe
-- one-time bootstrap for the existing owner account in auth.users.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Furniture Categories (Database-driven)
-- ----------------------------------------------------------------------------
create table if not exists public.furniture_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text unique not null,
  slug        text unique not null,
  description text,
  image_url   text,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists trg_furniture_categories_touch on public.furniture_categories;
create trigger trg_furniture_categories_touch
  before update on public.furniture_categories
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Project Categories (Database-driven)
-- ----------------------------------------------------------------------------
create table if not exists public.project_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text unique not null,
  slug        text unique not null,
  description text,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists trg_project_categories_touch on public.project_categories;
create trigger trg_project_categories_touch
  before update on public.project_categories
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Extend public.products (SKU, Stock, MRP/Discount, Category FK, Subcategory)
-- ----------------------------------------------------------------------------
alter table public.products add column if not exists category_id uuid references public.furniture_categories(id) on delete set null;
alter table public.products add column if not exists subcategory text;
alter table public.products add column if not exists original_price_inr integer;
alter table public.products add column if not exists discount_percent integer not null default 0;
alter table public.products add column if not exists stock_quantity integer not null default 1;
alter table public.products add column if not exists sku text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_original_price_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_original_price_check
      check (original_price_inr is null or original_price_inr >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_discount_percent_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_discount_percent_check
      check (discount_percent >= 0 and discount_percent <= 99);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_stock_quantity_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_stock_quantity_check
      check (stock_quantity >= 0);
  end if;
end $$;

create unique index if not exists idx_products_sku_unique
  on public.products (sku)
  where sku is not null and sku <> '';

-- ----------------------------------------------------------------------------
-- 4. Product Images & Price Change History
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url  text not null,
  caption    text,
  alt_text   text,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images (product_id, sort_order);

create table if not exists public.product_price_history (
  id                          uuid primary key default gen_random_uuid(),
  product_id                  uuid not null references public.products(id) on delete cascade,
  previous_price_inr          integer,
  new_price_inr               integer,
  previous_original_price_inr integer,
  new_original_price_inr      integer,
  previous_pricing_type       text,
  new_pricing_type            text,
  change_reason               text,
  changed_by                  uuid references auth.users(id) on delete set null,
  changed_by_email            text,
  created_at                  timestamptz not null default now()
);

create index if not exists idx_price_history_product on public.product_price_history (product_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Extend public.projects (Category FK, Start Date, Ongoing/Completed/On Hold)
-- ----------------------------------------------------------------------------
alter table public.projects add column if not exists category_id uuid references public.project_categories(id) on delete set null;
alter table public.projects add column if not exists start_date date;
alter table public.projects add column if not exists project_status text not null default 'completed';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_lifecycle_status_check' and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_lifecycle_status_check
      check (project_status in ('ongoing', 'completed', 'on_hold'));
  end if;
end $$;

create index if not exists idx_projects_lifecycle on public.projects (status, project_status, completed_on desc);

-- ----------------------------------------------------------------------------
-- 6. Extend public.enquiries (Project linkage + 'converted' status)
-- ----------------------------------------------------------------------------
alter table public.enquiries add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.enquiries add column if not exists project_name text;

alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries
  add constraint enquiries_status_check
  check (status in ('new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'completed', 'closed'));

-- ----------------------------------------------------------------------------
-- 7. Extend public.business_settings (Promotional Banner & Visibility Controls)
-- ----------------------------------------------------------------------------
alter table public.business_settings add column if not exists promo_banner_enabled boolean not null default false;
alter table public.business_settings add column if not exists promo_banner_text text;
alter table public.business_settings add column if not exists promo_banner_cta_label text;
alter table public.business_settings add column if not exists promo_banner_cta_href text;
alter table public.business_settings add column if not exists show_portfolio_public boolean not null default true;
alter table public.business_settings add column if not exists show_catalogue_public boolean not null default true;

-- ----------------------------------------------------------------------------
-- 8. Row Level Security on New Tables
-- ----------------------------------------------------------------------------
alter table public.furniture_categories  enable row level security;
alter table public.project_categories    enable row level security;
alter table public.product_images        enable row level security;
alter table public.product_price_history enable row level security;

-- furniture_categories
drop policy if exists "furniture_categories_public_read" on public.furniture_categories;
create policy "furniture_categories_public_read"
  on public.furniture_categories for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "furniture_categories_admin_all" on public.furniture_categories;
create policy "furniture_categories_admin_all"
  on public.furniture_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- project_categories
drop policy if exists "project_categories_public_read" on public.project_categories;
create policy "project_categories_public_read"
  on public.project_categories for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "project_categories_admin_all" on public.project_categories;
create policy "project_categories_admin_all"
  on public.project_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- product_images
drop policy if exists "product_images_table_public_read" on public.product_images;
create policy "product_images_table_public_read"
  on public.product_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_published = true
    )
  );

drop policy if exists "product_images_table_admin_all" on public.product_images;
create policy "product_images_table_admin_all"
  on public.product_images for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- product_price_history (Strictly Admin Only)
drop policy if exists "price_history_admin_all" on public.product_price_history;
create policy "price_history_admin_all"
  on public.product_price_history for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on table public.furniture_categories, public.project_categories, public.product_images to anon;
grant select, insert, update, delete on table public.furniture_categories, public.project_categories,
  public.product_images, public.product_price_history to authenticated;

-- ----------------------------------------------------------------------------
-- 9. Safe Owner Registration & One-Time Bootstrap (passwordless; matches existing auth.users)
-- ----------------------------------------------------------------------------
do $$
declare
  admin_count integer;
  target_auth record;
  first_auth record;
begin
  for target_auth in
    select id, email
    from auth.users
    where lower(email) in ('admin@kjl.com', 'admin@kjlfurniture.in')
  loop
    insert into public.admin_users (user_id, email, full_name, role, is_active)
    values (
      target_auth.id,
      coalesce(target_auth.email, 'admin@kjl.com'),
      'KJL Owner',
      'owner',
      true
    )
    on conflict (user_id) do update
      set email = excluded.email,
          is_active = true,
          role = 'owner';
  end loop;

  select count(*) into admin_count from public.admin_users;
  if admin_count = 0 then
    select id, email into first_auth
    from auth.users
    order by created_at asc
    limit 1;

    if first_auth.id is not null then
      insert into public.admin_users (user_id, email, full_name, role, is_active)
      values (
        first_auth.id,
        coalesce(first_auth.email, 'admin@kjl.com'),
        'KJL Owner',
        'owner',
        true
      )
      on conflict (user_id) do update
        set is_active = true,
            role = 'owner';
    end if;
  end if;
end $$;
