-- ============================================================================
-- KJL Furniture — Social Media Links Integration
-- Idempotent migration creating public.social_media_links with URL validation,
-- display ordering, active toggling, and strict RLS.
-- ============================================================================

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

create index if not exists idx_social_media_links_active_order
  on public.social_media_links (is_active, display_order);

drop trigger if exists trg_social_media_links_touch on public.social_media_links;
create trigger trg_social_media_links_touch
  before update on public.social_media_links
  for each row execute function public.touch_updated_at();

alter table public.social_media_links enable row level security;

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

grant select on table public.social_media_links to anon;
grant select, insert, update, delete on table public.social_media_links to authenticated;
