-- ============================================================================
-- KJL Furniture — Canonical Production Schema (v2 — Complete Owner Management)
-- Idempotent: safe on fresh databases or existing KJL databases.
-- Run this first in Supabase SQL Editor, then run supabase/seed.sql.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Shared updated_at trigger helper
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Admin Users & Authorization Helper
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text unique not null,
  full_name  text,
  role       text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_admin_users_touch on public.admin_users;
create trigger trg_admin_users_touch
  before update on public.admin_users
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and is_active = true
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and is_active = true
      and role = 'owner'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated;

-- 3. Business Settings & Website Controls (Singleton id = 1)
create table if not exists public.business_settings (
  id                    integer primary key default 1 check (id = 1),
  business_name         text not null default 'KJL Furniture',
  heritage_statement    text not null default 'Since 1986',
  founded_year          integer not null default 1986,
  logo_url              text default '/flogo.png',
  tagline               text not null default 'Crafting Furniture. Creating Legacies.',
  about_heading         text,
  about_body            text,
  business_history      text,
  phone                 text,
  whatsapp_number       text,
  email                 text,
  secondary_email       text,
  address               text,
  opening_hours         text,
  social_links          jsonb not null default '{}'::jsonb,
  footer_content        text,
  craftsmanship_pillars jsonb not null default '[]'::jsonb,
  legacy_milestones     jsonb not null default '[]'::jsonb,
  promo_banner_enabled  boolean not null default false,
  promo_banner_text     text,
  promo_banner_cta_label text,
  promo_banner_cta_href text,
  show_portfolio_public boolean not null default true,
  show_catalogue_public boolean not null default true,
  updated_at            timestamptz not null default now()
);

alter table public.business_settings add column if not exists promo_banner_enabled boolean not null default false;
alter table public.business_settings add column if not exists promo_banner_text text;
alter table public.business_settings add column if not exists promo_banner_cta_label text;
alter table public.business_settings add column if not exists promo_banner_cta_href text;
alter table public.business_settings add column if not exists show_portfolio_public boolean not null default true;
alter table public.business_settings add column if not exists show_catalogue_public boolean not null default true;

drop trigger if exists trg_business_settings_touch on public.business_settings;
create trigger trg_business_settings_touch
  before update on public.business_settings
  for each row execute function public.touch_updated_at();

-- 4. Homepage Sections
create table if not exists public.homepage_sections (
  id                  uuid primary key default gen_random_uuid(),
  section_key         text unique not null,
  label               text not null,
  is_enabled          boolean not null default true,
  sort_order          integer not null default 0,
  eyebrow             text,
  headline            text,
  subheadline         text,
  description         text,
  primary_cta_label   text,
  primary_cta_href    text,
  secondary_cta_label text,
  secondary_cta_href  text,
  image_url           text,
  gallery_images      jsonb not null default '[]'::jsonb,
  config              jsonb not null default '{}'::jsonb,
  updated_at          timestamptz not null default now()
);

drop trigger if exists trg_homepage_sections_touch on public.homepage_sections;
create trigger trg_homepage_sections_touch
  before update on public.homepage_sections
  for each row execute function public.touch_updated_at();

-- 5. Database-Driven Furniture & Project Categories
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

-- 6. Rooms & Room Zones (Dynamic 2D Room & Corner Finder)
create table if not exists public.rooms (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  slug                 text unique not null,
  short_description    text,
  hero_image_url       text,
  is_placeholder_image boolean not null default false,
  show_in_finder       boolean not null default true,
  is_published         boolean not null default true,
  sort_order           integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

drop trigger if exists trg_rooms_touch on public.rooms;
create trigger trg_rooms_touch
  before update on public.rooms
  for each row execute function public.touch_updated_at();

create table if not exists public.room_zones (
  id                        uuid primary key default gen_random_uuid(),
  room_id                   uuid not null references public.rooms(id) on delete cascade,
  name                      text not null,
  slug                      text not null,
  description               text,
  image_url                 text,
  is_placeholder_image      boolean not null default false,
  hotspot_x                 numeric(5,2) not null default 50,
  hotspot_y                 numeric(5,2) not null default 50,
  suggested_furniture_types text[] not null default '{}',
  is_published              boolean not null default true,
  sort_order                integer not null default 0,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (room_id, slug)
);

drop trigger if exists trg_room_zones_touch on public.room_zones;
create trigger trg_room_zones_touch
  before update on public.room_zones
  for each row execute function public.touch_updated_at();

-- 7. Products, Product Images & Price History
create table if not exists public.products (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  slug                 text unique,
  category             text not null,
  category_id          uuid references public.furniture_categories(id) on delete set null,
  subcategory          text,
  furniture_type       text,
  pricing_type         text not null default 'fixed' check (pricing_type in ('fixed', 'starting_from', 'on_request')),
  price_inr            integer check (price_inr is null or price_inr >= 0),
  starting_price_inr   integer check (starting_price_inr is null or starting_price_inr >= 0),
  original_price_inr   integer check (original_price_inr is null or original_price_inr >= 0),
  discount_percent     integer not null default 0 check (discount_percent >= 0 and discount_percent <= 99),
  stock_quantity       integer not null default 1 check (stock_quantity >= 0),
  sku                  text,
  image_url            text not null,
  gallery_urls         text[] not null default '{}',
  tag                  text,
  description          text,
  dimensions           text,
  material             text,
  finish_options       text[] not null default '{}',
  color_options        text[] not null default '{}',
  is_customizable      boolean not null default true,
  is_custom_made       boolean not null default false,
  is_featured          boolean not null default false,
  is_published         boolean not null default true,
  is_placeholder_image boolean not null default false,
  in_stock             boolean not null default true,
  primary_room_id      uuid references public.rooms(id) on delete set null,
  sort_order           integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

alter table public.products add column if not exists slug text;
alter table public.products add column if not exists category_id uuid references public.furniture_categories(id) on delete set null;
alter table public.products add column if not exists subcategory text;
alter table public.products add column if not exists furniture_type text;
alter table public.products add column if not exists pricing_type text not null default 'fixed';
alter table public.products add column if not exists starting_price_inr integer;
alter table public.products add column if not exists original_price_inr integer;
alter table public.products add column if not exists discount_percent integer not null default 0;
alter table public.products add column if not exists stock_quantity integer not null default 1;
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists gallery_urls text[] not null default '{}';
alter table public.products add column if not exists dimensions text;
alter table public.products add column if not exists material text;
alter table public.products add column if not exists finish_options text[] not null default '{}';
alter table public.products add column if not exists color_options text[] not null default '{}';
alter table public.products add column if not exists is_customizable boolean not null default true;
alter table public.products add column if not exists is_custom_made boolean not null default false;
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists is_published boolean not null default true;
alter table public.products add column if not exists is_placeholder_image boolean not null default false;
alter table public.products add column if not exists primary_room_id uuid references public.rooms(id) on delete set null;
alter table public.products add column if not exists sort_order integer not null default 0;
alter table public.products alter column price_inr drop not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_pricing_type_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_pricing_type_check
      check (pricing_type in ('fixed', 'starting_from', 'on_request'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_starting_price_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_starting_price_check
      check (starting_price_inr is null or starting_price_inr >= 0);
  end if;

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

update public.products
set slug = trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 6)
where slug is null or slug = '';

create unique index if not exists idx_products_slug_unique on public.products (slug);
create unique index if not exists idx_products_sku_unique
  on public.products (sku)
  where sku is not null and sku <> '';

drop trigger if exists trg_products_touch on public.products;
create trigger trg_products_touch
  before update on public.products
  for each row execute function public.touch_updated_at();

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

create table if not exists public.product_rooms (
  product_id uuid not null references public.products(id) on delete cascade,
  room_id    uuid not null references public.rooms(id) on delete cascade,
  primary key (product_id, room_id)
);

create table if not exists public.product_zones (
  product_id uuid not null references public.products(id) on delete cascade,
  zone_id    uuid not null references public.room_zones(id) on delete cascade,
  primary key (product_id, zone_id)
);

-- 8. Portfolio Projects & Ordered Project Images
create table if not exists public.projects (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  slug              text unique not null,
  room_category     text not null,
  category_id       uuid references public.project_categories(id) on delete set null,
  room_id           uuid references public.rooms(id) on delete set null,
  client_label      text,
  location          text,
  short_description text,
  description       text,
  furniture_used    text[] not null default '{}',
  highlights        text[] not null default '{}',
  cover_image_url   text not null,
  before_image_url  text,
  after_image_url   text,
  start_date        date,
  completed_on      date,
  project_status    text not null default 'completed' check (project_status in ('ongoing', 'completed', 'on_hold')),
  is_featured       boolean not null default false,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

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

drop trigger if exists trg_projects_touch on public.projects;
create trigger trg_projects_touch
  before update on public.projects
  for each row execute function public.touch_updated_at();

create table if not exists public.project_images (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_url  text not null,
  caption    text,
  alt_text   text,
  image_role text not null default 'gallery' check (image_role in ('gallery', 'before', 'after', 'detail')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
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

-- 9. Customer Reviews
create table if not exists public.reviews (
  id                  uuid primary key default gen_random_uuid(),
  customer_name       text not null,
  has_name_consent    boolean not null default true,
  location            text,
  project_or_category text,
  review_text         text not null,
  photo_url           text,
  review_date         date,
  status              text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  is_featured         boolean not null default false,
  show_on_homepage    boolean not null default false,
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

drop trigger if exists trg_reviews_touch on public.reviews;
create trigger trg_reviews_touch
  before update on public.reviews
  for each row execute function public.touch_updated_at();

-- 10. Customer Enquiries
create table if not exists public.enquiries (
  id                  uuid primary key default gen_random_uuid(),
  enquiry_type        text not null default 'custom_furniture',
  customer_name       text not null,
  phone               text not null,
  email               text,
  room_id             uuid references public.rooms(id) on delete set null,
  room_name           text,
  zone_id             uuid references public.room_zones(id) on delete set null,
  zone_name           text,
  product_id          uuid references public.products(id) on delete set null,
  product_name        text,
  project_id          uuid references public.projects(id) on delete set null,
  project_name        text,
  dimensions          text,
  material_preference text,
  budget_range        text,
  message             text,
  reference_image_url text,
  whatsapp_message    text,
  status              text not null default 'new' check (status in ('new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'completed', 'closed')),
  internal_notes      text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.enquiries add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.enquiries add column if not exists project_name text;
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries
  add constraint enquiries_status_check
  check (status in ('new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'completed', 'closed'));

drop trigger if exists trg_enquiries_touch on public.enquiries;
create trigger trg_enquiries_touch
  before update on public.enquiries
  for each row execute function public.touch_updated_at();

-- 11. Central Media Library
create table if not exists public.media_assets (
  id              uuid primary key default gen_random_uuid(),
  storage_bucket  text not null default 'kjl-media',
  storage_path    text not null,
  public_url      text not null,
  file_name       text not null,
  category        text not null default 'general',
  alt_text        text,
  width           integer,
  height          integer,
  file_size_bytes integer,
  mime_type       text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

drop trigger if exists trg_media_assets_touch on public.media_assets;
create trigger trg_media_assets_touch
  before update on public.media_assets
  for each row execute function public.touch_updated_at();

-- 11b. Social Media Links (Dynamic Profile Handles & Display Order)
create table if not exists public.social_media_links (
  id            uuid primary key default gen_random_uuid(),
  platform      text unique not null check (platform in ('instagram', 'facebook', 'pinterest', 'linkedin', 'x', 'youtube')),
  username      text,
  profile_url   text check (profile_url is null or profile_url = '' or profile_url ~* '^https?://[^\s]+$'),
  is_active     boolean not null default false,
  display_order integer not null default 0 check (display_order >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists trg_social_media_links_touch on public.social_media_links;
create trigger trg_social_media_links_touch
  before update on public.social_media_links
  for each row execute function public.touch_updated_at();

-- 12. Performance Indexes
create index if not exists idx_rooms_sort on public.rooms (sort_order, is_published);
create index if not exists idx_room_zones_room on public.room_zones (room_id, sort_order, is_published);
create index if not exists idx_products_published on public.products (is_published, is_featured, sort_order);
create index if not exists idx_product_images_product on public.product_images (product_id, sort_order);
create index if not exists idx_price_history_product on public.product_price_history (product_id, created_at desc);
create index if not exists idx_product_zones_zone on public.product_zones (zone_id);
create index if not exists idx_projects_status on public.projects (status, is_featured, sort_order);
create index if not exists idx_projects_lifecycle on public.projects (status, project_status, completed_on desc);
create index if not exists idx_project_images_project on public.project_images (project_id, sort_order);
create index if not exists idx_reviews_status on public.reviews (status, show_on_homepage, sort_order);
create index if not exists idx_enquiries_status on public.enquiries (status, created_at desc);
create index if not exists idx_media_assets_cat on public.media_assets (category, created_at desc);
create index if not exists idx_social_media_links_active_order on public.social_media_links (is_active, display_order);

-- 13. Row Level Security across all 19 tables
alter table public.admin_users           enable row level security;
alter table public.business_settings     enable row level security;
alter table public.homepage_sections     enable row level security;
alter table public.furniture_categories  enable row level security;
alter table public.project_categories    enable row level security;
alter table public.rooms                 enable row level security;
alter table public.room_zones            enable row level security;
alter table public.products              enable row level security;
alter table public.product_images        enable row level security;
alter table public.product_price_history enable row level security;
alter table public.product_rooms         enable row level security;
alter table public.product_zones         enable row level security;
alter table public.projects              enable row level security;
alter table public.project_images        enable row level security;
alter table public.works                 enable row level security;
alter table public.reviews               enable row level security;
alter table public.enquiries             enable row level security;
alter table public.media_assets          enable row level security;
alter table public.social_media_links    enable row level security;

-- admin_users
drop policy if exists "admin_users_read_self_or_admin" on public.admin_users;
create policy "admin_users_read_self_or_admin"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "admin_users_owner_write" on public.admin_users;
create policy "admin_users_owner_write"
  on public.admin_users for all
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

-- business_settings
drop policy if exists "business_settings_public_read" on public.business_settings;
create policy "business_settings_public_read"
  on public.business_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "business_settings_admin_all" on public.business_settings;
create policy "business_settings_admin_all"
  on public.business_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- homepage_sections
drop policy if exists "homepage_sections_public_read" on public.homepage_sections;
create policy "homepage_sections_public_read"
  on public.homepage_sections for select
  to anon, authenticated
  using (is_enabled = true);

drop policy if exists "homepage_sections_admin_all" on public.homepage_sections;
create policy "homepage_sections_admin_all"
  on public.homepage_sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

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

-- rooms & room_zones
drop policy if exists "rooms_public_read" on public.rooms;
create policy "rooms_public_read"
  on public.rooms for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "rooms_admin_all" on public.rooms;
create policy "rooms_admin_all"
  on public.rooms for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "room_zones_public_read" on public.room_zones;
create policy "room_zones_public_read"
  on public.room_zones for select
  to anon, authenticated
  using (
    is_published = true
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.is_published = true
    )
  );

drop policy if exists "room_zones_admin_all" on public.room_zones;
create policy "room_zones_admin_all"
  on public.room_zones for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- products, product_images & product_price_history
drop policy if exists "products_public_read" on public.products;
drop policy if exists "products_admin_write" on public.products;
drop policy if exists "products_admin_all" on public.products;

create policy "products_public_read"
  on public.products for select
  to anon, authenticated
  using (is_published = true);

create policy "products_admin_all"
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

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

drop policy if exists "price_history_admin_all" on public.product_price_history;
create policy "price_history_admin_all"
  on public.product_price_history for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "product_rooms_public_read" on public.product_rooms;
create policy "product_rooms_public_read"
  on public.product_rooms for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_published = true
    )
  );

drop policy if exists "product_rooms_admin_all" on public.product_rooms;
create policy "product_rooms_admin_all"
  on public.product_rooms for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "product_zones_public_read" on public.product_zones;
create policy "product_zones_public_read"
  on public.product_zones for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_published = true
    )
  );

drop policy if exists "product_zones_admin_all" on public.product_zones;
create policy "product_zones_admin_all"
  on public.product_zones for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- projects & project_images & works
drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read"
  on public.projects for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "projects_admin_all" on public.projects;
create policy "projects_admin_all"
  on public.projects for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "project_images_public_read" on public.project_images;
create policy "project_images_public_read"
  on public.project_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.status = 'published'
    )
  );

drop policy if exists "project_images_admin_all" on public.project_images;
create policy "project_images_admin_all"
  on public.project_images for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "works_public_read" on public.works;
drop policy if exists "works_admin_write" on public.works;
create policy "works_public_read"
  on public.works for select
  to anon, authenticated
  using (true);
create policy "works_admin_write"
  on public.works for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- reviews
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read"
  on public.reviews for select
  to anon, authenticated
  using (status = 'approved');

drop policy if exists "reviews_public_submit" on public.reviews;
create policy "reviews_public_submit"
  on public.reviews for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and is_featured = false
    and show_on_homepage = false
  );

drop policy if exists "reviews_admin_all" on public.reviews;
create policy "reviews_admin_all"
  on public.reviews for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- enquiries
drop policy if exists "enquiries_public_insert" on public.enquiries;
create policy "enquiries_public_insert"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    status = 'new'
    and internal_notes is null
  );

drop policy if exists "enquiries_admin_all" on public.enquiries;
create policy "enquiries_admin_all"
  on public.enquiries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- media_assets
drop policy if exists "media_assets_public_read" on public.media_assets;
create policy "media_assets_public_read"
  on public.media_assets for select
  to anon, authenticated
  using (true);

drop policy if exists "media_assets_admin_all" on public.media_assets;
create policy "media_assets_admin_all"
  on public.media_assets for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- social_media_links
drop policy if exists "social_media_links_public_read" on public.social_media_links;
create policy "social_media_links_public_read"
  on public.social_media_links for select
  to anon, authenticated
  using (is_active = true and profile_url is not null and profile_url <> '');

drop policy if exists "social_media_links_admin_all" on public.social_media_links;
create policy "social_media_links_admin_all"
  on public.social_media_links for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 14. Table Grants
grant select on table public.business_settings, public.homepage_sections,
  public.furniture_categories, public.project_categories,
  public.rooms, public.room_zones, public.products, public.product_images,
  public.product_rooms, public.product_zones, public.projects, public.project_images,
  public.works, public.reviews, public.media_assets, public.social_media_links
  to anon;

grant insert on table public.reviews, public.enquiries to anon;

grant select, insert, update, delete on table public.admin_users, public.business_settings,
  public.homepage_sections, public.furniture_categories, public.project_categories,
  public.rooms, public.room_zones, public.products, public.product_images,
  public.product_price_history, public.product_rooms, public.product_zones,
  public.projects, public.project_images, public.works, public.reviews,
  public.enquiries, public.media_assets, public.social_media_links
  to authenticated;

-- 15. Storage Buckets & Policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('kjl-media', 'kjl-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('enquiry-references', 'enquiry-references', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kjl_media_public_read" on storage.objects;
create policy "kjl_media_public_read"
  on storage.objects for select
  using (bucket_id = 'kjl-media');

drop policy if exists "kjl_media_admin_insert" on storage.objects;
create policy "kjl_media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'kjl-media' and public.is_admin());

drop policy if exists "kjl_media_admin_update" on storage.objects;
create policy "kjl_media_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'kjl-media' and public.is_admin());

drop policy if exists "kjl_media_admin_delete" on storage.objects;
create policy "kjl_media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'kjl-media' and public.is_admin());

drop policy if exists "enquiry_refs_admin_read" on storage.objects;
create policy "enquiry_refs_admin_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'enquiry-references' and public.is_admin());

drop policy if exists "enquiry_refs_public_insert" on storage.objects;
create policy "enquiry_refs_public_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'enquiry-references');

drop policy if exists "enquiry_refs_admin_delete" on storage.objects;
create policy "enquiry_refs_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'enquiry-references' and public.is_admin());

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- 16. Safe Owner Registration & One-Time Bootstrap (passwordless; matches existing auth.users)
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


-- ============================================================================
-- KJL Furniture — Initial Seed Data (Idempotent)
-- Note: Zero fabricated customer projects and zero fake customer reviews.
-- Starter catalogue items & rooms use visual placeholders (is_placeholder_image = true)
-- that the owner can replace from the Admin Dashboard at any time.
-- ============================================================================

-- 0. Database-Driven Furniture & Project Categories
insert into public.furniture_categories (name, slug, description, image_url, is_active, sort_order) values
  ('Sofas',             'sofas',             'Deep-seated architectural sofas and corner lounge seating.',             '/images/placeholders/room-living.jpg',   true, 1),
  ('Beds',              'beds',              'Solid-wood platform beds and upholstered headboard frames.',             '/images/placeholders/room-bedroom.jpg',  true, 2),
  ('Wardrobes',         'wardrobes',         'Tailored sliding, hinged, and fluted floor-to-ceiling wardrobes.',       '/images/placeholders/room-wardrobe.jpg', true, 3),
  ('Dining Tables',     'dining-tables',     'Hand-planed walnut and teak tables proportioned for family dining.',    '/images/placeholders/room-dining.jpg',   true, 4),
  ('Chairs',            'chairs',            'Sculpted dining chairs, accent armchairs, and reading seating.',         '/images/placeholders/hero-interior.jpg', true, 5),
  ('Office Furniture',  'office-furniture',  'Executive writing desks, study workstations, and library walls.',        '/images/placeholders/room-office.jpg',   true, 6),
  ('TV Units',          'tv-units',          'Architectural media consoles with concealed cable management.',          '/images/placeholders/room-living.jpg',   true, 7),
  ('Coffee Tables',     'coffee-tables',     'Low-profile solid wood centre tables and nesting side tables.',          '/images/placeholders/craft-joinery.jpg', true, 8),
  ('Custom Furniture',  'custom-furniture',  'Made-to-measure corner cabinets, alcoves, and bespoke joinery.',         '/images/placeholders/room-custom.jpg',   true, 9)
on conflict (slug) do nothing;

insert into public.project_categories (name, slug, description, is_active, sort_order) values
  ('Residential Furniture',  'residential-furniture',  'Complete private home furnishing and solid-wood joinery.',          true, 1),
  ('Commercial Furniture',   'commercial-furniture',   'Custom timber cabinetry and seating for studios and showrooms.',    true, 2),
  ('Office Furniture',       'office-furniture',       'Executive workstations, meeting tables, and wall libraries.',       true, 3),
  ('Bedroom Interiors',      'bedroom-interiors',      'Beds, bedside units, dressing corners, and full-wall wardrobes.',   true, 4),
  ('Living Room Interiors',  'living-room-interiors',  'TV console walls, seating, display shelving, and corner units.',   true, 5),
  ('Modular Kitchen',        'modular-kitchen',        'Precision kitchen cabinetry, pantry tall units, and hardware.',     true, 6),
  ('Custom Furniture',       'custom-furniture',       'Bespoke one-of-a-kind commissions tailored to room geometry.',     true, 7),
  ('Hotel Furniture',        'hotel-furniture',        'Boutique hospitality suites, headboards, desks, and dining.',       true, 8),
  ('Other',                  'other',                  'Special architectural carpentry and restoration commissions.',        true, 9)
on conflict (slug) do nothing;

-- 1. Business Settings
insert into public.business_settings (
  id,
  business_name,
  heritage_statement,
  founded_year,
  logo_url,
  tagline,
  about_heading,
  about_body,
  business_history,
  phone,
  whatsapp_number,
  email,
  secondary_email,
  address,
  opening_hours,
  social_links,
  footer_content,
  craftsmanship_pillars,
  legacy_milestones
) values (
  1,
  'KJL Furniture',
  'Since 1986',
  1986,
  '/flogo.png',
  'Crafting Furniture. Creating Legacies.',
  'Four Decades of Craftsmanship. Countless Spaces Made Special.',
  'Since 1986, KJL Furniture has shaped residential interiors with thoughtful design, seasoned timber, and made-to-fit proportions built for real homes.',
  'Every milestone below can be customised directly through the KJL Admin Dashboard with genuine workshop photographs and family history notes.',
  '+91 91529 71707',
  '919152971707',
  'team@kjlfurnitures.com',
  'info@kjlfurnitures.com',
  'Digha Gaon, Navi Mumbai 400708',
  'Monday – Saturday · 10:00 AM – 7:00 PM (Showroom & Workshop Visits by Appointment)',
  '{"instagram": "", "facebook": "", "pinterest": "", "youtube": ""}'::jsonb,
  'Handcrafted since 1986. Thoughtfully built around your rooms, corners, and daily life.',
  '[
    {
      "id": "pillar-timber",
      "title": "Timber Selection",
      "subtitle": "Grain, seasoning & proportion",
      "description": "Every board is inspected for grain continuity, moisture balance, and structural character before it meets the bench.",
      "image_url": "/images/placeholders/craft-workshop.jpg"
    },
    {
      "id": "pillar-joinery",
      "title": "Joinery & Structure",
      "subtitle": "Clean edges & traditional joints",
      "description": "Precision mortise-and-tenon, dovetail drawers, and flush edges engineered for quiet, dependable daily use.",
      "image_url": "/images/placeholders/craft-joinery.jpg"
    },
    {
      "id": "pillar-finishing",
      "title": "Finishing & Installation",
      "subtitle": "Warm hand-rubbed surfaces & tailored fit",
      "description": "Careful sanding, warm matte finishes, and measured installation designed around your walls and room clearances.",
      "image_url": "/images/placeholders/room-wardrobe.jpg"
    }
  ]'::jsonb,
  '[
    {
      "id": "ms-1",
      "phase": "Chapter 01",
      "title": "Where It Began",
      "description": "Our journey began in 1986 with a hands-on workshop grounded in solid carpentry, patience, and honest workmanship.",
      "image_url": "/images/placeholders/craft-workshop.jpg"
    },
    {
      "id": "ms-2",
      "phase": "Chapter 02",
      "title": "Learning the Craft",
      "description": "Years spent refining timber seasoning, joinery precision, and enduring proportions across everyday home pieces.",
      "image_url": "/images/placeholders/craft-joinery.jpg"
    },
    {
      "id": "ms-3",
      "phase": "Chapter 03",
      "title": "Growing Through Experience",
      "description": "Working closely with families and architects taught us how real homes use every wall, alcove, and quiet corner.",
      "image_url": "/images/placeholders/room-living.jpg"
    },
    {
      "id": "ms-4",
      "phase": "Chapter 04",
      "title": "Bringing New Designs to Life",
      "description": "Blending timeless wood warmth with contemporary storage, clean hardware, and custom room-specific layouts.",
      "image_url": "/images/placeholders/room-wardrobe.jpg"
    },
    {
      "id": "ms-5",
      "phase": "Chapter 05",
      "title": "Continuing the Legacy",
      "description": "Today, KJL Furniture crafts made-to-fit furniture tailored to the exact measurements and rhythm of your home.",
      "image_url": "/images/placeholders/hero-interior.jpg"
    }
  ]'::jsonb
)
on conflict (id) do update set
  business_name = excluded.business_name,
  heritage_statement = excluded.heritage_statement;

-- 2. Homepage Sections
insert into public.homepage_sections (
  section_key, label, is_enabled, sort_order, eyebrow, headline, subheadline, description,
  primary_cta_label, primary_cta_href, secondary_cta_label, secondary_cta_href, image_url
) values
  (
    'hero', 'Hero Experience', true, 1,
    'Handcrafted Since 1986',
    'Crafting Furniture. Creating Legacies.',
    'Since 1986, we have believed that great furniture is more than what fills a room. It is what makes a space feel like home.',
    'Every space has a story. We bring it to life with thoughtfully designed furniture, skilled craftsmanship and attention to every detail.',
    'Explore Our Furniture', '/furniture',
    'Discover Our Story', '/our-story',
    '/images/placeholders/hero-interior.jpg'
  ),
  (
    'legacy', 'Our Legacy', true, 2,
    'Our Heritage',
    'Four Decades of Craftsmanship. Countless Spaces Made Special.',
    'Made for your space. Built to last.',
    'From our founding bench in 1986 to custom-fitted homes today, our craft has always centred on measured proportions and personal care.',
    'Read Our Story', '/our-story',
    null, null,
    '/images/placeholders/craft-workshop.jpg'
  ),
  (
    'craftsmanship', 'Craftsmanship You Can See', true, 3,
    'Detail & Materiality',
    'Quality you can see. Craftsmanship you can trust.',
    'Thoughtful timber selection, clean joinery, and hand-finished surfaces.',
    'Look closely at the grain alignment, crisp edges, flush drawer reveals, and solid construction behind every KJL piece.',
    'Explore Custom Furniture', '/custom-enquiry',
    null, null,
    '/images/placeholders/craft-joinery.jpg'
  ),
  (
    'rooms', 'Explore Furniture by Room', true, 4,
    'Curated by Space',
    'Find the Right Furniture for Every Room.',
    'Furniture designed around the way you live.',
    'Browse collections tailored to the function, scale, and atmosphere of every room in your home.',
    'View All Furniture', '/furniture',
    null, null,
    '/images/placeholders/room-living.jpg'
  ),
  (
    'room_finder', 'Room & Corner Finder', true, 5,
    'Interactive Space Discovery',
    'Match Furniture to Your Exact Wall or Corner.',
    'Select a room, point to an empty corner or wall, and discover pieces proportioned to fit.',
    'No two homes share identical wall lengths or empty corners. Start from your room and explore suitable designs or commission exact dimensions.',
    'Open Room & Corner Finder', '/room-finder',
    'Request Custom Dimensions', '/custom-enquiry',
    '/images/placeholders/room-bedroom.jpg'
  ),
  (
    'projects', 'Our Best Projects', true, 6,
    'Completed Spaces',
    'Spaces We''ve Had the Privilege to Create.',
    'Real residential woodwork, custom wardrobes, and whole-room furniture installations.',
    'Explore finished projects curated by our team — published only when real photographs and project details are ready.',
    'Explore Our Projects', '/projects',
    null, null,
    '/images/placeholders/room-dining.jpg'
  ),
  (
    'reviews', 'Customer Experiences', true, 7,
    'Client Reflections',
    'Built on Trust. Remembered for Generations.',
    'Approved feedback shared with consent by KJL Furniture homeowners.',
    'Every testimonial published here comes directly from genuine customer experiences approved by our team.',
    'Read All Reviews', '/reviews',
    null, null,
    null
  ),
  (
    'final_enquiry', 'Final Enquiry Section', true, 8,
    'Start a Conversation',
    'Let''s Create Something Beautiful for Your Space.',
    'Share your room measurements, corner layout, or reference inspiration with our craftspeople.',
    'Whether you are furnishing a single empty corner or an entire home, we are glad to guide timber selection, sizing, and pricing.',
    'Discuss Your Furniture', '/contact',
    'Request a Custom Design', '/custom-enquiry',
    '/images/placeholders/room-custom.jpg'
  )
on conflict (section_key) do nothing;

-- 3. Rooms (8 Categories)
insert into public.rooms (name, slug, short_description, hero_image_url, is_placeholder_image, show_in_finder, is_published, sort_order) values
  ('Bedroom',              'bedroom',              'Serene bed walls, bedside storage, built-in wardrobes, and quiet corner pieces.', '/images/placeholders/room-bedroom.jpg',  true, true,  true, 1),
  ('Living Room',          'living-room',          'Architectural TV walls, seating anchors, consoles, and corner display units.',    '/images/placeholders/room-living.jpg',   true, true,  true, 2),
  ('Dining Room',          'dining-room',          'Warm solid-wood dining tables, crockery units, and gathering sideboards.',        '/images/placeholders/room-dining.jpg',   true, true,  true, 3),
  ('Kids'' Room',          'kids-room',            'Calm, durable study corners, beds, and modular storage designed to grow.',        '/images/placeholders/room-kids.jpg',     true, true,  true, 4),
  ('Home Office',          'home-office',          'Focused workstations, shelving walls, and organised storage corners.',          '/images/placeholders/room-office.jpg',   true, true,  true, 5),
  ('Study Room',           'study-room',           'Quiet desks, book walls, and reading corners crafted for daily focus.',          '/images/placeholders/room-office.jpg',   true, true,  true, 6),
  ('Storage & Wardrobes',  'storage-and-wardrobes','Floor-to-ceiling wardrobes, linen cabinets, and tailored storage walls.',        '/images/placeholders/room-wardrobe.jpg', true, false, true, 7),
  ('Custom Furniture',     'custom-furniture',     'One-of-a-kind pieces dimensioned precisely for unique alcoves and corners.',     '/images/placeholders/room-custom.jpg',   true, false, true, 8)
on conflict (slug) do nothing;

-- 4. Room Zones / Corners (Dynamic Finder Hotspots)
with room_map as (
  select id, slug from public.rooms
)
insert into public.room_zones (room_id, name, slug, description, image_url, is_placeholder_image, hotspot_x, hotspot_y, suggested_furniture_types, is_published, sort_order)
select rm.id, z.name, z.slug, z.description, z.image_url, true, z.hx, z.hy, z.types, true, z.sort_order
from (
  values
    -- Bedroom (8 zones)
    ('bedroom', 'Bed Wall',              'bed-wall',              'Primary headboard and upholstered or solid-wood bed framing.',             '/images/placeholders/room-bedroom.jpg', 50.0, 56.0, array['Bed Frame','Headboard Panelling'], 1),
    ('bedroom', 'Left Bedside Corner',   'left-bedside-corner',   'Compact nightstand drawers and bedside storage proportioned for reach.',     '/images/placeholders/room-bedroom.jpg', 32.0, 62.0, array['Bedside Table','Wall-Mounted Shelf'], 2),
    ('bedroom', 'Right Bedside Corner',  'right-bedside-corner',  'Balanced right-side table, drawer cabinet, or compact lamp ledge.',        '/images/placeholders/room-bedroom.jpg', 68.0, 62.0, array['Bedside Table','Compact Drawers'], 3),
    ('bedroom', 'Wardrobe Wall',         'wardrobe-wall',         'Full-height sliding or hinged wardrobes tailored to ceiling height.',      '/images/placeholders/room-wardrobe.jpg', 88.0, 44.0, array['Wardrobe','Tall Storage'], 4),
    ('bedroom', 'Window Corner',         'window-corner',         'Low window seating bench, daylight reading chair, or slim console.',       '/images/placeholders/room-bedroom.jpg', 15.0, 58.0, array['Window Bench','Accent Chair'], 5),
    ('bedroom', 'Empty Bedroom Corner',  'empty-bedroom-corner',  'Turn unused bedroom corners into warm, purposeful storage or display.',     '/images/placeholders/room-custom.jpg',  24.0, 40.0, array['Corner Storage Unit','Corner Shelf','Display Cabinet','Dressing Unit'], 6),
    ('bedroom', 'Study / Work Corner',   'study-work-corner',     'Quiet compact writing desk and overhead shelf tucked beside the bed wall.', '/images/placeholders/room-office.jpg',  76.0, 74.0, array['Compact Study Desk','Wall Shelf'], 7),
    ('bedroom', 'Dressing Area',         'dressing-area',         'Mirrored dressing unit, jewellery drawers, and upholstered stool.',          '/images/placeholders/room-wardrobe.jpg', 78.0, 52.0, array['Dressing Unit','Vanity Drawers'], 8),

    -- Living Room (6 zones)
    ('living-room', 'TV Wall',                'tv-wall',                'Low-profile floating or floor-standing walnut media console and wall panelling.', '/images/placeholders/room-living.jpg', 42.0, 54.0, array['TV Unit','Media Console'], 1),
    ('living-room', 'Sofa-Side Corner',       'sofa-side-corner',       'End tables, tall lamp stands, and slim side storage next to seating.',          '/images/placeholders/room-living.jpg', 86.0, 76.0, array['Side Table','Corner Shelf'], 2),
    ('living-room', 'Empty Corner',           'empty-corner',           'Architectural corner shelving or tall curio cabinet tailored to tight angles.',  '/images/placeholders/room-custom.jpg', 12.0, 72.0, array['Corner Display Cabinet','Corner Shelving'], 3),
    ('living-room', 'Display / Storage Wall', 'display-storage-wall',   'Open bookcase and closed lower cabinetry for ceramics, books, and heirlooms.',  '/images/placeholders/room-living.jpg', 57.0, 38.0, array['Display Cabinet','Sideboard','Bookshelf'], 4),
    ('living-room', 'Window-Side Area',       'window-side-area',       'Daylight accent chair, bench seating, or low coffee ledge.',                    '/images/placeholders/room-living.jpg', 78.0, 56.0, array['Lounge Chair','Bench'], 5),
    ('living-room', 'Entrance Area',          'entrance-area',          'Slim entryway console table and shoe storage cabinet with clean reveal lines.', '/images/placeholders/room-custom.jpg', 21.0, 72.0, array['Console Table','Shoe Cabinet'], 6),

    -- Dining Room (4 zones)
    ('dining-room', 'Dining Table Area',       'dining-table-area',      'Solid-wood dining tables and ergonomic chairs proportioned for seating comfort.', '/images/placeholders/room-dining.jpg', 50.0, 66.0, array['Dining Table','Dining Chair'], 1),
    ('dining-room', 'Crockery / Storage Wall', 'crockery-storage-wall',  'Sideboards and tall crockery cabinets with glass uppers and linen drawers.',    '/images/placeholders/room-dining.jpg', 42.0, 34.0, array['Crockery Unit','Sideboard'], 2),
    ('dining-room', 'Empty Corner',            'empty-corner',           'Compact corner bar cabinet or vertical display shelf beside the dining table.', '/images/placeholders/room-custom.jpg', 92.0, 62.0, array['Corner Cabinet','Tall Shelf'], 3),
    ('dining-room', 'Display Cabinet Area',    'display-cabinet-area',   'Fluted glass and solid-wood vitrine designed to showcase tableware.',           '/images/placeholders/room-dining.jpg', 69.0, 40.0, array['Display Cabinet','Console'], 4),

    -- Kids Room (5 zones)
    ('kids-room', 'Study Corner',      'study-corner',      'Well-lit wooden desk with drawer storage sized for growing focus.',       '/images/placeholders/room-kids.jpg',     48.0, 60.0, array['Study Desk','Book Rack'], 1),
    ('kids-room', 'Bedside Area',      'bedside-area',      'Rounded-edge bedside table and low lamp shelf within easy reach.',         '/images/placeholders/room-kids.jpg',     73.0, 56.0, array['Bedside Table','Nightstand'], 2),
    ('kids-room', 'Toy Storage Area',  'toy-storage-area',  'Low accessible cubbies and soft-close drawers keeping floors tidy.',        '/images/placeholders/room-kids.jpg',     48.0, 32.0, array['Modular Storage','Low Cabinet'], 3),
    ('kids-room', 'Wardrobe Wall',     'wardrobe-wall',     'Custom kids'' wardrobe with adjustable hanging rails and deep drawers.',    '/images/placeholders/room-wardrobe.jpg', 54.0, 18.0, array['Wardrobe','Closet Unit'], 4),
    ('kids-room', 'Reading Corner',    'reading-corner',    'Low corner bookshelf and cushioned nook beside natural daylight.',          '/images/placeholders/room-kids.jpg',     15.0, 58.0, array['Corner Bookshelf','Window Bench'], 5),

    -- Home Office (4 zones)
    ('home-office', 'Main Workstation Wall', 'main-workstation-wall', 'Executive solid-wood writing desk with concealed cable routing.',         '/images/placeholders/room-office.jpg', 50.0, 62.0, array['Writing Desk','Workstation'], 1),
    ('home-office', 'Storage Corner',        'storage-corner',        'File credenza and vertical corner cabinet for quiet desk organisation.',   '/images/placeholders/room-custom.jpg', 88.0, 68.0, array['Corner Storage','Credenza'], 2),
    ('home-office', 'Bookshelf Area',        'bookshelf-area',        'Floor-to-ceiling library shelving in solid timber and warm brass detail.',  '/images/placeholders/room-office.jpg', 52.0, 28.0, array['Bookshelf','Library Wall'], 3),
    ('home-office', 'Meeting Area',          'meeting-area',          'Compact round consultation table and tailored guest armchairs.',          '/images/placeholders/room-office.jpg', 28.0, 72.0, array['Meeting Table','Accent Chair'], 4),

    -- Study Room (4 zones)
    ('study-room', 'Main Desk Wall',          'main-desk-wall',          'Dedicated writing desk wall crafted for focus and generous legroom.',     '/images/placeholders/room-office.jpg', 50.0, 62.0, array['Study Desk','Writing Table'], 1),
    ('study-room', 'Book Wall',               'book-wall',               'Architectural library shelving customised to room width and ceiling line.','/images/placeholders/room-office.jpg', 52.0, 28.0, array['Bookshelf','Wall Storage'], 2),
    ('study-room', 'Reading Corner',          'reading-corner',          'Supportive timber lounge chair with slim side ledge by the window.',      '/images/placeholders/room-living.jpg', 26.0, 68.0, array['Lounge Chair','Side Table'], 3),
    ('study-room', 'Compact Storage Corner',  'compact-storage-corner',  'Vertical corner cabinet keeping papers, books, and stationery out of sight.','/images/placeholders/room-custom.jpg', 88.0, 68.0, array['Corner Storage Unit','Tall Cabinet'], 4)
) as z(room_slug, name, slug, description, image_url, hx, hy, types, sort_order)
join room_map rm on rm.slug = z.room_slug
on conflict (room_id, slug) do nothing;

-- 5. Curated Starter Furniture Catalogue (Placeholder imagery marked explicitly)
insert into public.products (
  name, slug, category, subcategory, furniture_type, pricing_type, price_inr, starting_price_inr,
  original_price_inr, discount_percent, stock_quantity, sku,
  image_url, gallery_urls, tag, description, dimensions, material,
  finish_options, color_options, is_customizable, is_custom_made, is_featured, is_published, is_placeholder_image, sort_order
) values
  (
    'Aarav Corner Storage Tower', 'aarav-corner-storage-tower', 'Custom Furniture', 'Corner Cabinets', 'Corner Storage Unit',
    'starting_from', null, 42000, 48000, 13, 4, 'KJL-CST-001',
    '/images/placeholders/room-custom.jpg',
    array['/images/placeholders/room-custom.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Corner Fit',
    'A tall, space-efficient corner storage unit with fluted lower doors and warm open shelving tailored for empty bedroom or living room corners.',
    '75 cm (W) x 75 cm (D) x 210 cm (H) — Customisable',
    'Seasoned Teak & Natural Veneer',
    array['Natural Matte Oil', 'Deep Walnut', 'Warm Honey Satin'],
    array['Walnut', 'Smoked Teak', 'Natural Oak'],
    true, true, true, true, true, 1
  ),
  (
    'Soham Curved Corner Shelf', 'soham-curved-corner-shelf', 'Custom Furniture', 'Corner Shelving', 'Corner Shelf',
    'fixed', 24500, null, 28000, 13, 6, 'KJL-CCS-002',
    '/images/placeholders/craft-joinery.jpg',
    array['/images/placeholders/craft-joinery.jpg', '/images/placeholders/room-bedroom.jpg'],
    'Customisable',
    'Five-tier sculpted corner shelving with softened bullnose edges that brings warmth and display space into compact bedroom or dining corners.',
    '48 cm (W) x 48 cm (D) x 168 cm (H)',
    'Solid Burma Teak & Ash',
    array['Hand-Rubbed Wax', 'Warm Matte Lacquer'],
    array['Warm Walnut', 'Natural Teak'],
    true, false, true, true, true, 2
  ),
  (
    'Nira Compact Dressing & Corner Unit', 'nira-compact-dressing-corner-unit', 'Custom Furniture', 'Dressing Units', 'Dressing Unit',
    'on_request', null, null, null, 0, 2, 'KJL-CDU-003',
    '/images/placeholders/room-wardrobe.jpg',
    array['/images/placeholders/room-wardrobe.jpg', '/images/placeholders/room-bedroom.jpg'],
    'Made to Order',
    'Designed specifically for unused bedroom corners or dressing alcoves: tall framed mirror, concealed jewellery tray, and slim linen drawers.',
    'Customised to corner wall dimensions',
    'Solid Wood Frame & Brass Hardware',
    array['Matte Ivory + Walnut', 'Full Walnut Grain'],
    array['Walnut & Ivory', 'Teak & Brass'],
    true, true, false, true, true, 3
  ),
  (
    'Vanya Bedside Drawer Table', 'vanya-bedside-drawer-table', 'Beds', 'Bedside Tables', 'Bedside Table',
    'fixed', 19500, null, 22500, 13, 8, 'KJL-BDT-004',
    '/images/placeholders/room-bedroom.jpg',
    array['/images/placeholders/room-bedroom.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Bestseller',
    'Proportioned bedside table with two dovetail soft-close drawers, recessed finger pulls, and an open lower shelf for night reading.',
    '50 cm (W) x 42 cm (D) x 56 cm (H)',
    'Solid Walnut & Brass Trim',
    array['Natural Satin', 'Espresso Walnut'],
    array['Deep Walnut', 'Warm Teak'],
    true, false, true, true, true, 4
  ),
  (
    'Daksh Low-Profile Platform Bed', 'daksh-low-profile-platform-bed', 'Beds', 'Platform Beds', 'Bed Frame',
    'starting_from', null, 88000, 96000, 8, 3, 'KJL-LPB-005',
    '/images/placeholders/room-bedroom.jpg',
    array['/images/placeholders/room-bedroom.jpg'],
    'Signature',
    'Architectural solid-wood bed frame featuring softly angled headboard joinery, upholstered linen cushions, and optional hydraulic under-bed storage.',
    'King / Queen / Custom Sizes',
    'Solid Teak & Belgian Linen',
    array['Deep Walnut', 'Natural Teak'],
    array['Walnut & Oatmeal Linen', 'Teak & Warm Sand'],
    true, true, true, true, true, 5
  ),
  (
    'Kavi Fluted Wall Wardrobe', 'kavi-fluted-wall-wardrobe', 'Wardrobes', 'Full-Height Wardrobes', 'Wardrobe',
    'on_request', null, null, null, 0, 2, 'KJL-FWW-006',
    '/images/placeholders/room-wardrobe.jpg',
    array['/images/placeholders/room-wardrobe.jpg', '/images/placeholders/craft-workshop.jpg'],
    'Custom Fit',
    'Floor-to-ceiling modular wardrobe combining vertical fluted timber panels, warm matte shutters, and bespoke interior drawer layouts.',
    'Built to exact wall width & ceiling height',
    'Hardwood Core, Timber Veneer & Brass Pulls',
    array['Fluted Walnut & Warm Beige', 'Full Natural Teak'],
    array['Walnut & Cashmere', 'Natural Oak'],
    true, true, true, true, true, 6
  ),
  (
    'Rhea Architectural TV Console', 'rhea-architectural-tv-console', 'TV Units', 'Media Consoles', 'TV Unit',
    'starting_from', null, 54000, 62000, 13, 5, 'KJL-ATC-007',
    '/images/placeholders/room-living.jpg',
    array['/images/placeholders/room-living.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Living Anchor',
    'Clean horizontal TV console with slatted acoustic media bays, concealed cable routing, and generous drawer storage for living walls.',
    '180–260 cm (W) x 42 cm (D) x 50 cm (H)',
    'Solid Walnut & Brushed Brass',
    array['Matte Open-Pore Walnut', 'Warm Teak Oil'],
    array['Deep Walnut', 'Natural Teak'],
    true, true, true, true, true, 7
  ),
  (
    'Tara Glass-Front Display Cabinet', 'tara-glass-front-display-cabinet', 'Custom Furniture', 'Display Vitrines', 'Display Cabinet',
    'starting_from', null, 68000, 76000, 11, 3, 'KJL-GDC-008',
    '/images/placeholders/room-dining.jpg',
    array['/images/placeholders/room-dining.jpg', '/images/placeholders/room-custom.jpg'],
    'Heirloom',
    'Tall dining or living corner vitrine pairing solid timber framing, fluted glass doors, and deep lower crockery drawers.',
    '95 cm (W) x 45 cm (D) x 205 cm (H)',
    'Solid Teak, Fluted Glass & Brass',
    array['Warm Walnut Matte', 'Dark Heritage Stain'],
    array['Walnut', 'Heritage Teak'],
    true, true, true, true, true, 8
  ),
  (
    'Anand Six-Seater Gathering Table', 'anand-six-seater-gathering-table', 'Dining Tables', 'Solid Wood Dining', 'Dining Table',
    'starting_from', null, 76000, 84000, 10, 4, 'KJL-SGT-009',
    '/images/placeholders/room-dining.jpg',
    array['/images/placeholders/room-dining.jpg', '/images/placeholders/craft-workshop.jpg'],
    'Signature',
    'Hand-planed dining table with softly chamfered solid timber top and wedged mortise-and-tenon legs proportioned for six to ten guests.',
    '180–240 cm (L) x 95 cm (W) x 76 cm (H)',
    'Solid Seasoned Walnut / Teak',
    array['Matte Hardwax Oil', 'Satin Natural Seal'],
    array['Deep Walnut', 'Golden Teak'],
    true, true, true, true, true, 9
  ),
  (
    'Prana Kids Study & Book Nook', 'prana-kids-study-book-nook', 'Office Furniture', 'Study Desks', 'Study Desk',
    'fixed', 34000, null, 38000, 11, 5, 'KJL-KSN-010',
    '/images/placeholders/room-kids.jpg',
    array['/images/placeholders/room-kids.jpg'],
    'Child-Safe Edges',
    'Thoughtfully rounded solid-oak study desk with pinboard rail, under-desk book cubbies, and gentle water-based matte finish.',
    '120 cm (W) x 58 cm (D) x 74 cm (H)',
    'Solid Oak & Birch Ply',
    array['Natural Low-VOC Matte'],
    array['Natural Oak', 'Warm Ivory & Oak'],
    true, false, false, true, true, 10
  ),
  (
    'Veda Executive Writing Desk', 'veda-executive-writing-desk', 'Office Furniture', 'Executive Desks', 'Writing Desk',
    'starting_from', null, 58000, 65000, 11, 4, 'KJL-EWD-011',
    '/images/placeholders/room-office.jpg',
    array['/images/placeholders/room-office.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Workspace',
    'Generous home-office writing table with leather-lined stationery drawer, hidden power tray, and chamfered timber legs.',
    '150 cm (W) x 72 cm (D) x 75 cm (H)',
    'Solid Walnut & Antique Brass',
    array['Deep Walnut Oil', 'Warm Oak Matte'],
    array['Deep Walnut', 'Natural Oak'],
    true, true, true, true, true, 11
  )
on conflict (slug) do nothing;

-- Sync category_id on products from furniture_categories
update public.products p
set category_id = fc.id
from public.furniture_categories fc
where lower(p.category) = lower(fc.name)
  and p.category_id is null;

-- 6. Link Products to Rooms & Zones Dynamically
with p as (select id, slug from public.products),
     r as (select id, slug from public.rooms)
insert into public.product_rooms (product_id, room_id)
select p.id, r.id
from (
  values
    ('aarav-corner-storage-tower',        'bedroom'),
    ('aarav-corner-storage-tower',        'living-room'),
    ('aarav-corner-storage-tower',        'home-office'),
    ('aarav-corner-storage-tower',        'custom-furniture'),
    ('soham-curved-corner-shelf',         'bedroom'),
    ('soham-curved-corner-shelf',         'living-room'),
    ('soham-curved-corner-shelf',         'dining-room'),
    ('soham-curved-corner-shelf',         'study-room'),
    ('nira-compact-dressing-corner-unit', 'bedroom'),
    ('nira-compact-dressing-corner-unit', 'custom-furniture'),
    ('vanya-bedside-drawer-table',        'bedroom'),
    ('vanya-bedside-drawer-table',        'kids-room'),
    ('daksh-low-profile-platform-bed',    'bedroom'),
    ('kavi-fluted-wall-wardrobe',         'bedroom'),
    ('kavi-fluted-wall-wardrobe',         'kids-room'),
    ('kavi-fluted-wall-wardrobe',         'storage-and-wardrobes'),
    ('rhea-architectural-tv-console',     'living-room'),
    ('tara-glass-front-display-cabinet',  'dining-room'),
    ('tara-glass-front-display-cabinet',  'living-room'),
    ('anand-six-seater-gathering-table',  'dining-room'),
    ('prana-kids-study-book-nook',        'kids-room'),
    ('prana-kids-study-book-nook',        'study-room'),
    ('veda-executive-writing-desk',       'home-office'),
    ('veda-executive-writing-desk',       'study-room'),
    ('veda-executive-writing-desk',       'bedroom')
) as links(prod_slug, room_slug)
join p on p.slug = links.prod_slug
join r on r.slug = links.room_slug
on conflict do nothing;

with p as (select id, slug from public.products),
     z as (
       select rz.id, r.slug as room_slug, rz.slug as zone_slug
       from public.room_zones rz
       join public.rooms r on r.id = rz.room_id
     )
insert into public.product_zones (product_id, zone_id)
select p.id, z.id
from (
  values
    -- Bedroom -> Empty Bedroom Corner
    ('aarav-corner-storage-tower',        'bedroom', 'empty-bedroom-corner'),
    ('soham-curved-corner-shelf',         'bedroom', 'empty-bedroom-corner'),
    ('nira-compact-dressing-corner-unit', 'bedroom', 'empty-bedroom-corner'),
    ('nira-compact-dressing-corner-unit', 'bedroom', 'dressing-area'),
    -- Bedroom -> Bedside & Walls
    ('vanya-bedside-drawer-table',        'bedroom', 'left-bedside-corner'),
    ('vanya-bedside-drawer-table',        'bedroom', 'right-bedside-corner'),
    ('daksh-low-profile-platform-bed',    'bedroom', 'bed-wall'),
    ('kavi-fluted-wall-wardrobe',         'bedroom', 'wardrobe-wall'),
    ('veda-executive-writing-desk',       'bedroom', 'study-work-corner'),
    ('soham-curved-corner-shelf',         'bedroom', 'window-corner'),

    -- Living Room
    ('rhea-architectural-tv-console',     'living-room', 'tv-wall'),
    ('aarav-corner-storage-tower',        'living-room', 'empty-corner'),
    ('soham-curved-corner-shelf',         'living-room', 'empty-corner'),
    ('soham-curved-corner-shelf',         'living-room', 'sofa-side-corner'),
    ('tara-glass-front-display-cabinet',  'living-room', 'display-storage-wall'),

    -- Dining Room
    ('anand-six-seater-gathering-table',  'dining-room', 'dining-table-area'),
    ('tara-glass-front-display-cabinet',  'dining-room', 'crockery-storage-wall'),
    ('tara-glass-front-display-cabinet',  'dining-room', 'display-cabinet-area'),
    ('soham-curved-corner-shelf',         'dining-room', 'empty-corner'),

    -- Kids Room
    ('prana-kids-study-book-nook',        'kids-room', 'study-corner'),
    ('vanya-bedside-drawer-table',        'kids-room', 'bedside-area'),
    ('kavi-fluted-wall-wardrobe',         'kids-room', 'wardrobe-wall'),

    -- Home Office & Study Room
    ('veda-executive-writing-desk',       'home-office', 'main-workstation-wall'),
    ('aarav-corner-storage-tower',        'home-office', 'storage-corner'),
    ('veda-executive-writing-desk',       'study-room',  'main-desk-wall'),
    ('soham-curved-corner-shelf',         'study-room',  'compact-storage-corner')
) as zlinks(prod_slug, room_slug, zone_slug)
join p on p.slug = zlinks.prod_slug
join z on z.room_slug = zlinks.room_slug and z.zone_slug = zlinks.zone_slug
on conflict do nothing;

-- 7. Official KJL Furniture Social Media Profiles (Idempotent)
insert into public.social_media_links (platform, username, profile_url, is_active, display_order) values
  ('instagram', '@kjl_furniture',  'https://www.instagram.com/kjl_furniture?cnvx=MWEyNHJjMmV6N2FwbQ==', true, 1),
  ('facebook',  'KJL Furniture',   'https://www.facebook.com/share/1DCT9mPkXK/', true, 2),
  ('pinterest', 'KJL Furniture',   'https://pin.it/1H6MfSnUd', true, 3),
  ('linkedin',  'Kajal Furniture', 'https://www.linkedin.com/in/kajal-furniture-undefined-bb8637454?utm_source=share_via&utm_content=profile&utm_medium=member_android', true, 4),
  ('x',         '@KajalFurniture7','https://x.com/KajalFurniture7', true, 5),
  ('youtube',   '@KajalFurniture', 'https://www.youtube.com/@KajalFurniture', true, 6)
on conflict (platform) do nothing;

-- NOTE: Intentionally NO seeded fake completed projects or fake customer reviews.
-- Add real customer projects & genuine approved reviews via /admin.
