import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function collectFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
    if (statSync(full).isDirectory()) {
      results.push(...collectFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe('Security, RLS, and Authenticity Invariants', () => {
  it('does not hardcode Supabase credentials or service_role keys in frontend code', () => {
    const supabaseClientFile = readFileSync(join(ROOT, 'src', 'lib', 'supabase.ts'), 'utf8');
    expect(supabaseClientFile).toContain('import.meta.env.VITE_SUPABASE_URL');
    expect(supabaseClientFile).toContain('import.meta.env.VITE_SUPABASE_ANON_KEY');
    expect(supabaseClientFile).not.toContain('supabase.co');
    expect(supabaseClientFile).not.toContain('sb_publishable_');
    expect(supabaseClientFile).not.toContain('service_role');

    const srcFiles = collectFiles(join(ROOT, 'src')).filter((f) => !f.includes('__tests__'));
    for (const f of srcFiles) {
      const content = readFileSync(f, 'utf8');
      expect(content).not.toContain('service_role');
    }
  });

  it('enables RLS and enforces public.is_admin() across all tables in supabase/schema.sql', () => {
    const schema = readFileSync(join(ROOT, 'supabase', 'schema.sql'), 'utf8');
    const completeSetup = readFileSync(join(ROOT, 'supabase', 'complete_setup.sql'), 'utf8');

    const expectedTables = [
      'admin_users',
      'business_settings',
      'homepage_sections',
      'furniture_categories',
      'project_categories',
      'rooms',
      'room_zones',
      'products',
      'product_rooms',
      'product_zones',
      'product_images',
      'product_price_history',
      'projects',
      'project_images',
      'works',
      'reviews',
      'enquiries',
      'media_assets',
      'social_media_links',
    ];

    for (const table of expectedTables) {
      expect(schema).toMatch(
        new RegExp(`alter table public\\.${table}\\s+enable row level security;`, 'i')
      );
    }

    expect(schema).toContain('create or replace function public.is_admin()');
    expect(schema).toContain('using (public.is_admin())');
    expect(schema).not.toMatch(/for all\s+to authenticated\s+using\s*\(\s*true\s*\)/i);
    expect(schema).toMatch(/price_inr >= 0/);
    expect(schema).toMatch(/stock_quantity >= 0/);
    expect(schema).not.toMatch(/create policy[^;]*on public\.product_price_history\s+for select\s+to anon/i);
    expect(completeSetup).toContain('public.is_admin()');
    expect(completeSetup).toContain('insert into public.furniture_categories');
  });

  it('seeds zero fake projects, zero fake reviews, and removes legacy template fabrications', () => {
    const seed = readFileSync(join(ROOT, 'supabase', 'seed.sql'), 'utf8');
    expect(seed).not.toMatch(/insert into public\.projects/i);
    expect(seed).not.toMatch(/insert into public\.reviews/i);

    const srcFiles = collectFiles(join(ROOT, 'src')).filter((f) => !f.includes('__tests__'));
    const forbiddenLegacyClaims = [
      'Maison Aurum',
      'Firenze',
      '12,000+',
      'Lifetime Frame warranty',
      'ARCHITECTURAL DIGEST',
      'Priya Sharma',
      'Rohan Mehta',
      'Villa Bianchi',
    ];

    for (const f of srcFiles) {
      const text = readFileSync(f, 'utf8');
      for (const claim of forbiddenLegacyClaims) {
        expect(text).not.toContain(claim);
      }
    }
  });

  it('does not hardcode any KJL social media profile URLs in frontend source code', () => {
    const srcFiles = collectFiles(join(ROOT, 'src')).filter((f) => !f.includes('__tests__'));
    const hardcodedSocialSnippets = [
      'instagram.com/kjl_furniture',
      'facebook.com/share/1DCT9mPkXK',
      'pin.it/1H6MfSnUd',
      'linkedin.com/in/kajal-furniture',
      'x.com/KajalFurniture7',
      'youtube.com/@KajalFurniture',
    ];

    for (const f of srcFiles) {
      const text = readFileSync(f, 'utf8');
      for (const snippet of hardcodedSocialSnippets) {
        expect(text).not.toContain(snippet);
      }
    }
  });
});
