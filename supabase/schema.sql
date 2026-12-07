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
