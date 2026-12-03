import { createClient } from '@supabase/supabase-js';

const url = "https://ixkaxraovpemepwjifsx.supabase.co"
const key = "sb_publishable_1yPzccEACeihZ65cWMsBsw_M2NgziZL"

if (!url || !key) {
  throw new Error(
    '[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Add them to .env.local and restart the dev server.'
  );
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});