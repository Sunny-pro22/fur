# Supabase Setup Guide — KJL Furniture

Follow these steps to connect and secure your KJL Furniture website & Owner Admin Dashboard with Supabase.

## 1. Environment Variables

Copy `.env.example` to `.env.local` and add your Supabase project credentials (never put `service_role` keys in frontend code):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

If deploying to Vercel, Netlify, or Cloudflare Pages, configure these exact two `VITE_*` variables in your hosting environment.

---

## 2. One-Step Database Setup (SQL Editor)

1. Open your Supabase Dashboard → **SQL Editor → New Query**.
2. Paste and run the complete idempotent setup script [`supabase/complete_setup.sql`](./supabase/complete_setup.sql) (which runs both [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/seed.sql`](./supabase/seed.sql)).
   - Safely creates or upgrades all 18 tables (`admin_users`, `business_settings`, `homepage_sections`, `furniture_categories`, `project_categories`, `rooms`, `room_zones`, `products`, `product_images`, `product_price_history`, `product_rooms`, `product_zones`, `projects`, `project_images`, `works`, `reviews`, `enquiries`, `media_assets`).
   - Enables Row Level Security (`RLS`) on every table and sets up storage buckets (`kjl-media`, `enquiry-references`, `product-images`).
   - Seeds database-driven furniture & project categories, rooms, 2D room corner hotspots, and clearly marked placeholder catalogue items (zero fake customer projects or fake reviews).
   - **Automatic Existing-Owner Bootstrap**: If `public.admin_users` is empty and you already have an owner account created in **Authentication → Users**, the script automatically registers that existing owner as active in `public.admin_users`.

*(If you already ran `schema.sql` earlier and only need the latest business management tables/columns, you can also run [`supabase/migrations/202612060002_business_management_upgrade.sql`](./supabase/migrations/202612060002_business_management_upgrade.sql) + [`supabase/seed.sql`](./supabase/seed.sql)).*

---

## 3. Registering or Adding Another Owner / Admin User

If you create a new user in **Authentication → Users** (or signed in before running the setup script), you can register them securely in SQL Editor by email:

```sql
insert into public.admin_users (user_id, email, full_name, role, is_active)
select id, email, 'KJL Owner', 'owner', true
from auth.users
where lower(email) = 'admin@kjl.com'
on conflict (user_id) do update
  set is_active = true,
      role = 'owner';
```

Then sign in at `/admin` (or click **Re-check Admin Access** if already signed in).

---

## 4. Security Verification Checklist

- **Public (`anon`)**: Can read only published products (`is_published = true`), active categories (`is_active = true`), published rooms/zones, published projects (`status = 'published'`), approved reviews (`status = 'approved'`), enabled homepage sections, and business settings. Can insert `new` enquiries and `pending` reviews only. Cannot read `enquiries`, `product_price_history`, `admin_users`, unpublished products, or draft projects.
- **Authenticated non-admin**: Blocked from `/admin/*` routes and rejected by `public.is_admin()` on all write policies.
- **Active Admin (`admin_users.is_active = true`)**: Full management access across furniture, pricing & price history, inventory, categories, rooms & corners, projects & galleries, reviews, media library, enquiries, and website settings.
