import { isSupabaseConfigured, requireSupabase, supabase } from './supabase';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_FURNITURE_CATEGORIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_PROJECT_CATEGORIES,
  DEFAULT_ROOMS,
} from '../data/defaults';
import { optimizeImageFile } from '../utils/imageOptimizer';
import { calculateDiscountPercent, slugify } from '../utils/format';
import { isValidSocialUrl } from '../utils/social';
import type {
  AdminUser,
  BusinessSettings,
  DashboardMetrics,
  Enquiry,
  EnquiryStatus,
  FurnitureCategory,
  HomepageSection,
  MediaAsset,
  Product,
  ProductImage,
  ProductPriceHistory,
  ProductWithRelations,
  Project,
  ProjectCategory,
  ProjectImage,
  ProjectLifecycleStatus,
  Review,
  ReviewStatus,
  Room,
  RoomWithZones,
  RoomZone,
  SocialMediaLink,
  SocialPlatform,
} from '../types/database';

function isSchemaMissingError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    err.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

// ============================================================================
// Site Bootstrap (Settings, Homepage Sections, Categories, Rooms & Zones)
// ============================================================================

export interface SiteBootstrapResult {
  settings: BusinessSettings;
  sections: HomepageSection[];
  rooms: RoomWithZones[];
  furnitureCategories: FurnitureCategory[];
  projectCategories: ProjectCategory[];
  socialLinks: SocialMediaLink[];
  schemaMissing: boolean;
  fromLiveDb: boolean;
}

export async function fetchSiteBootstrap(includeAdminDisabled = false): Promise<SiteBootstrapResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      settings: DEFAULT_BUSINESS_SETTINGS,
      sections: DEFAULT_HOMEPAGE_SECTIONS,
      rooms: DEFAULT_ROOMS,
      furnitureCategories: DEFAULT_FURNITURE_CATEGORIES,
      projectCategories: DEFAULT_PROJECT_CATEGORIES,
      socialLinks: [],
      schemaMissing: false,
      fromLiveDb: false,
    };
  }

  let schemaMissing = false;

  const settingsPromise = supabase.from('business_settings').select('*').eq('id', 1).maybeSingle();
  const sectionsQuery = supabase
    .from('homepage_sections')
    .select('*')
    .order('sort_order', { ascending: true });
  if (!includeAdminDisabled) sectionsQuery.eq('is_enabled', true);

  const roomsQuery = supabase
    .from('rooms')
    .select('*')
    .order('sort_order', { ascending: true });
  if (!includeAdminDisabled) roomsQuery.eq('is_published', true);

  const zonesQuery = supabase
    .from('room_zones')
    .select('*')
    .order('sort_order', { ascending: true });
  if (!includeAdminDisabled) zonesQuery.eq('is_published', true);

  const furnCatQuery = supabase
    .from('furniture_categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (!includeAdminDisabled) furnCatQuery.eq('is_active', true);

  const projCatQuery = supabase
    .from('project_categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (!includeAdminDisabled) projCatQuery.eq('is_active', true);

  const socialQuery = supabase
    .from('social_media_links')
    .select('*')
    .order('display_order', { ascending: true });
  if (!includeAdminDisabled) socialQuery.eq('is_active', true);

  const [settingsRes, sectionsRes, roomsRes, zonesRes, furnCatRes, projCatRes, socialRes] =
    await Promise.all([
      settingsPromise,
      sectionsQuery,
      roomsQuery,
      zonesQuery,
      furnCatQuery,
      projCatQuery,
      socialQuery,
    ]);

  if (
    isSchemaMissingError(settingsRes.error) ||
    isSchemaMissingError(sectionsRes.error) ||
    isSchemaMissingError(roomsRes.error) ||
    isSchemaMissingError(zonesRes.error) ||
    isSchemaMissingError(furnCatRes.error) ||
    isSchemaMissingError(projCatRes.error)
  ) {
    schemaMissing = true;
  }

  const settings: BusinessSettings = settingsRes.data
    ? {
        ...DEFAULT_BUSINESS_SETTINGS,
        ...(settingsRes.data as Partial<BusinessSettings>),
        social_links:
          (settingsRes.data as BusinessSettings).social_links ??
          DEFAULT_BUSINESS_SETTINGS.social_links,
        craftsmanship_pillars:
          Array.isArray((settingsRes.data as BusinessSettings).craftsmanship_pillars) &&
          (settingsRes.data as BusinessSettings).craftsmanship_pillars.length > 0
            ? (settingsRes.data as BusinessSettings).craftsmanship_pillars
            : DEFAULT_BUSINESS_SETTINGS.craftsmanship_pillars,
        legacy_milestones:
          Array.isArray((settingsRes.data as BusinessSettings).legacy_milestones) &&
          (settingsRes.data as BusinessSettings).legacy_milestones.length > 0
            ? (settingsRes.data as BusinessSettings).legacy_milestones
            : DEFAULT_BUSINESS_SETTINGS.legacy_milestones,
        promo_banner_enabled: Boolean(
          (settingsRes.data as Partial<BusinessSettings>).promo_banner_enabled
        ),
        show_portfolio_public:
          (settingsRes.data as Partial<BusinessSettings>).show_portfolio_public !== false,
        show_catalogue_public:
          (settingsRes.data as Partial<BusinessSettings>).show_catalogue_public !== false,
      }
    : DEFAULT_BUSINESS_SETTINGS;

  const rawSections = (sectionsRes.data as HomepageSection[] | null) ?? [];
  const sections: HomepageSection[] =
    rawSections.length > 0
      ? rawSections.map((s) => ({
          ...s,
          gallery_images: Array.isArray(s.gallery_images) ? s.gallery_images : [],
          config: s.config ?? {},
        }))
      : DEFAULT_HOMEPAGE_SECTIONS;

  const rawRooms = (roomsRes.data as Room[] | null) ?? [];
  const rawZones = (zonesRes.data as RoomZone[] | null) ?? [];

  let rooms: RoomWithZones[];
  if (rawRooms.length > 0) {
    const zonesByRoom = new Map<string, RoomZone[]>();
    for (const z of rawZones) {
      const list = zonesByRoom.get(z.room_id) ?? [];
      list.push({
        ...z,
        hotspot_x: Number(z.hotspot_x ?? 50),
        hotspot_y: Number(z.hotspot_y ?? 50),
        suggested_furniture_types: z.suggested_furniture_types ?? [],
      });
      zonesByRoom.set(z.room_id, list);
    }
    rooms = rawRooms.map((r) => ({
      ...r,
      zones: zonesByRoom.get(r.id) ?? [],
    }));
  } else {
    rooms = schemaMissing ? DEFAULT_ROOMS : [];
  }

  const rawFurnCats = (furnCatRes.data as FurnitureCategory[] | null) ?? [];
  const furnitureCategories =
    rawFurnCats.length > 0
      ? rawFurnCats
      : schemaMissing || furnCatRes.error
        ? DEFAULT_FURNITURE_CATEGORIES
        : [];

  const rawProjCats = (projCatRes.data as ProjectCategory[] | null) ?? [];
  const projectCategories =
    rawProjCats.length > 0
      ? rawProjCats
      : schemaMissing || projCatRes.error
        ? DEFAULT_PROJECT_CATEGORIES
        : [];

  const socialLinks = (socialRes.data as SocialMediaLink[] | null) ?? [];

  return {
    settings,
    sections,
    rooms,
    furnitureCategories,
    projectCategories,
    socialLinks,
    schemaMissing,
    fromLiveDb: !schemaMissing && Boolean(settingsRes.data || rawRooms.length || rawSections.length),
  };
}

// ============================================================================
// Categories CRUD (Furniture Categories & Project Categories)
// ============================================================================

export async function fetchFurnitureCategories(includeInactive = true): Promise<FurnitureCategory[]> {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_FURNITURE_CATEGORIES;
  }
  let q = supabase.from('furniture_categories').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) q = q.eq('is_active', true);
  const { data, error } = await q;
  if (error) {
    if (isSchemaMissingError(error)) return DEFAULT_FURNITURE_CATEGORIES;
    throw error;
  }
  return (data as FurnitureCategory[]) ?? [];
}

export async function saveFurnitureCategory(
  input: Omit<FurnitureCategory, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<FurnitureCategory> {
  const client = requireSupabase();
  const slug = slugify(input.slug || input.name) || `category-${Date.now()}`;
  const payload = {
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || null,
    image_url: input.image_url?.trim() || null,
    is_active: input.is_active,
    sort_order: Number(input.sort_order ?? 0),
  };
  if (input.id) {
    const { data, error } = await client
      .from('furniture_categories')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as FurnitureCategory;
  }
  const { data, error } = await client
    .from('furniture_categories')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data as FurnitureCategory;
}

export async function deleteFurnitureCategory(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('furniture_categories').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchProjectCategories(includeInactive = true): Promise<ProjectCategory[]> {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_PROJECT_CATEGORIES;
  }
  let q = supabase.from('project_categories').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) q = q.eq('is_active', true);
  const { data, error } = await q;
  if (error) {
    if (isSchemaMissingError(error)) return DEFAULT_PROJECT_CATEGORIES;
    throw error;
  }
  return (data as ProjectCategory[]) ?? [];
}

export async function saveProjectCategory(
  input: Omit<ProjectCategory, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<ProjectCategory> {
  const client = requireSupabase();
  const slug = slugify(input.slug || input.name) || `project-cat-${Date.now()}`;
  const payload = {
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || null,
    is_active: input.is_active,
    sort_order: Number(input.sort_order ?? 0),
  };
  if (input.id) {
    const { data, error } = await client
      .from('project_categories')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as ProjectCategory;
  }
  const { data, error } = await client
    .from('project_categories')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return data as ProjectCategory;
}

export async function deleteProjectCategory(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('project_categories').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// Products, Inventory & Price Management
// ============================================================================

function mapProductRow(row: Record<string, unknown>): ProductWithRelations {
  const prodRooms = Array.isArray(row.product_rooms)
    ? (row.product_rooms as { room_id: string }[]).map((x) => x.room_id)
    : [];
  const prodZones = Array.isArray(row.product_zones)
    ? (row.product_zones as { zone_id: string }[]).map((x) => x.zone_id)
    : [];
  const prodImgs = Array.isArray(row.product_images)
    ? ([...(row.product_images as ProductImage[])].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      ))
    : undefined;

  const priceInr =
    row.price_inr !== null && row.price_inr !== undefined ? Number(row.price_inr) : null;
  const startingPrice =
    row.starting_price_inr !== null && row.starting_price_inr !== undefined
      ? Number(row.starting_price_inr)
      : null;
  const originalPrice =
    row.original_price_inr !== null && row.original_price_inr !== undefined
      ? Number(row.original_price_inr)
      : null;
  const pricingType = (row.pricing_type as Product['pricing_type']) ?? 'fixed';
  const effectiveSell = pricingType === 'starting_from' ? startingPrice : priceInr;
  const computedDiscount =
    row.discount_percent !== undefined && row.discount_percent !== null
      ? Number(row.discount_percent)
      : calculateDiscountPercent(originalPrice, effectiveSell);

  const stockQty =
    row.stock_quantity !== undefined && row.stock_quantity !== null
      ? Number(row.stock_quantity)
      : row.in_stock === false
        ? 0
        : 1;

  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    slug: String(row.slug || slugify(String(row.name ?? '')) + '-' + String(row.id).slice(0, 6)),
    category: String(row.category ?? 'Custom Furniture'),
    category_id: (row.category_id as string | null) ?? null,
    subcategory: (row.subcategory as string | null) ?? null,
    furniture_type: (row.furniture_type as string | null) ?? null,
    pricing_type: pricingType,
    price_inr: priceInr,
    starting_price_inr: startingPrice,
    original_price_inr: originalPrice,
    discount_percent: computedDiscount,
    stock_quantity: stockQty,
    sku: (row.sku as string | null) ?? null,
    image_url: String(row.image_url ?? ''),
    gallery_urls: Array.isArray(row.gallery_urls) ? (row.gallery_urls as string[]) : [],
    tag: (row.tag as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    dimensions: (row.dimensions as string | null) ?? null,
    material: (row.material as string | null) ?? null,
    finish_options: Array.isArray(row.finish_options) ? (row.finish_options as string[]) : [],
    color_options: Array.isArray(row.color_options) ? (row.color_options as string[]) : [],
    is_customizable: row.is_customizable !== false,
    is_custom_made: Boolean(row.is_custom_made),
    is_featured: Boolean(row.is_featured),
    is_published: row.is_published !== false,
    is_placeholder_image: Boolean(row.is_placeholder_image),
    in_stock: row.in_stock !== false && stockQty > 0,
    primary_room_id: (row.primary_room_id as string | null) ?? null,
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at as string | undefined,
    updated_at: row.updated_at as string | undefined,
    images: prodImgs,
    room_ids: prodRooms,
    zone_ids: prodZones,
  };
}

export async function fetchProducts(options?: {
  includeUnpublished?: boolean;
}): Promise<{ products: ProductWithRelations[]; schemaMissing: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: options?.includeUnpublished
        ? DEFAULT_PRODUCTS
        : DEFAULT_PRODUCTS.filter((p) => p.is_published),
      schemaMissing: false,
    };
  }

  let query = supabase
    .from('products')
    .select('*, product_rooms(room_id), product_zones(zone_id), product_images(*)')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (!options?.includeUnpublished) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query;

  if (error) {
    if (isSchemaMissingError(error)) {
      const legacyRes = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (!legacyRes.error && legacyRes.data) {
        return {
          products: legacyRes.data.map((r) => mapProductRow(r as Record<string, unknown>)),
          schemaMissing: true,
        };
      }
      return { products: DEFAULT_PRODUCTS, schemaMissing: true };
    }
    throw error;
  }

  return {
    products: (data ?? []).map((r) => mapProductRow(r as Record<string, unknown>)),
    schemaMissing: false,
  };
}

export async function fetchProductBySlug(slugOrId: string): Promise<ProductWithRelations | null> {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_PRODUCTS.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null;
  }

  const bySlug = await supabase
    .from('products')
    .select('*, product_rooms(room_id), product_zones(zone_id), product_images(*)')
    .eq('slug', slugOrId)
    .maybeSingle();

  if (bySlug.error) {
    if (isSchemaMissingError(bySlug.error)) {
      return DEFAULT_PRODUCTS.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null;
    }
    throw bySlug.error;
  }

  if (bySlug.data) {
    return mapProductRow(bySlug.data as Record<string, unknown>);
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(slugOrId);
  if (!isUuid) return null;

  const byId = await supabase
    .from('products')
    .select('*, product_rooms(room_id), product_zones(zone_id), product_images(*)')
    .eq('id', slugOrId)
    .maybeSingle();

  if (byId.error) throw byId.error;
  return byId.data ? mapProductRow(byId.data as Record<string, unknown>) : null;
}

export interface SaveProductInput {
  id?: string;
  name: string;
  slug?: string;
  category: string;
  category_id?: string | null;
  subcategory?: string | null;
  furniture_type: string | null;
  pricing_type: Product['pricing_type'];
  price_inr: number | null;
  starting_price_inr: number | null;
  original_price_inr?: number | null;
  stock_quantity?: number;
  sku?: string | null;
  image_url: string;
  gallery_urls: string[];
  tag: string | null;
  description: string | null;
  dimensions: string | null;
  material: string | null;
  finish_options: string[];
  color_options: string[];
  is_customizable: boolean;
  is_custom_made: boolean;
  is_featured: boolean;
  is_published: boolean;
  is_placeholder_image?: boolean;
  in_stock: boolean;
  primary_room_id: string | null;
  sort_order?: number;
  room_ids: string[];
  zone_ids: string[];
}

export async function saveProduct(input: SaveProductInput): Promise<ProductWithRelations> {
  const client = requireSupabase();

  const fixedPrice =
    input.pricing_type === 'fixed' && input.price_inr !== null ? Number(input.price_inr) : null;
  const startingPrice =
    input.pricing_type === 'starting_from' && input.starting_price_inr !== null
      ? Number(input.starting_price_inr)
      : null;
  const originalPrice =
    input.original_price_inr !== undefined && input.original_price_inr !== null
      ? Number(input.original_price_inr)
      : null;
  const stockQty =
    input.stock_quantity !== undefined ? Number(input.stock_quantity) : input.in_stock ? 1 : 0;

  if (fixedPrice !== null && fixedPrice < 0) throw new Error('Selling price cannot be negative.');
  if (startingPrice !== null && startingPrice < 0)
    throw new Error('Starting price cannot be negative.');
  if (originalPrice !== null && originalPrice < 0)
    throw new Error('Original MRP price cannot be negative.');
  if (stockQty < 0) throw new Error('Stock quantity cannot be negative.');

  const sellingForDiscount = input.pricing_type === 'starting_from' ? startingPrice : fixedPrice;
  const discountPercent = calculateDiscountPercent(originalPrice, sellingForDiscount);

  const baseSlug = slugify(input.slug || input.name) || `piece-${Date.now()}`;
  const uniqueSlug = input.id
    ? baseSlug
    : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const payload = {
    name: input.name.trim(),
    slug: uniqueSlug,
    category: input.category.trim(),
    category_id: input.category_id || null,
    subcategory: input.subcategory?.trim() || null,
    furniture_type: input.furniture_type?.trim() || null,
    pricing_type: input.pricing_type,
    price_inr: fixedPrice,
    starting_price_inr: startingPrice,
    original_price_inr: originalPrice,
    discount_percent: discountPercent,
    stock_quantity: stockQty,
    sku: input.sku?.trim() || null,
    image_url: input.image_url.trim(),
    gallery_urls: input.gallery_urls.filter(Boolean),
    tag: input.tag?.trim() || null,
    description: input.description?.trim() || null,
    dimensions: input.dimensions?.trim() || null,
    material: input.material?.trim() || null,
    finish_options: input.finish_options.filter(Boolean),
    color_options: input.color_options.filter(Boolean),
    is_customizable: input.is_customizable,
    is_custom_made: input.is_custom_made,
    is_featured: input.is_featured,
    is_published: input.is_published,
    is_placeholder_image: Boolean(input.is_placeholder_image),
    in_stock: stockQty > 0 ? input.in_stock : false,
    primary_room_id: input.primary_room_id || input.room_ids[0] || null,
    sort_order: input.sort_order ?? 0,
  };

  let previousRow: Partial<Product> | null = null;
  if (input.id) {
    const { data: prev } = await client.from('products').select('*').eq('id', input.id).maybeSingle();
    previousRow = prev as Partial<Product> | null;
  }

  let savedId = input.id;
  if (input.id) {
    const { data, error } = await client
      .from('products')
      .update(payload)
      .eq('id', input.id)
      .select('id')
      .single();
    if (error) throw error;
    savedId = data.id;
  } else {
    const { data, error } = await client.from('products').insert(payload).select('id').single();
    if (error) throw error;
    savedId = data.id;
  }

  // Record price history if edited and price changed
  if (
    previousRow &&
    (previousRow.price_inr !== fixedPrice ||
      previousRow.starting_price_inr !== startingPrice ||
      previousRow.original_price_inr !== originalPrice ||
      previousRow.pricing_type !== input.pricing_type)
  ) {
    const { data: authData } = await client.auth.getUser();
    const prevEffective =
      previousRow.pricing_type === 'starting_from'
        ? previousRow.starting_price_inr ?? null
        : previousRow.price_inr ?? null;
    await client.from('product_price_history').insert({
      product_id: savedId!,
      previous_price_inr: prevEffective,
      new_price_inr: sellingForDiscount,
      previous_original_price_inr: previousRow.original_price_inr ?? null,
      new_original_price_inr: originalPrice,
      previous_pricing_type: previousRow.pricing_type ?? null,
      new_pricing_type: input.pricing_type,
      change_reason: 'Updated via Furniture Editor',
      changed_by: authData.user?.id ?? null,
      changed_by_email: authData.user?.email ?? null,
    });
  }

  // Sync product_images
  await client.from('product_images').delete().eq('product_id', savedId);
  const allImgs = Array.from(
    new Set([input.image_url.trim(), ...input.gallery_urls.map((u) => u.trim()).filter(Boolean)])
  );
  if (allImgs.length > 0) {
    const imgRows = allImgs.map((url, idx) => ({
      product_id: savedId!,
      image_url: url,
      is_primary: idx === 0,
      sort_order: idx + 1,
    }));
    const { error: insImgsErr } = await client.from('product_images').insert(imgRows);
    if (insImgsErr && !isSchemaMissingError(insImgsErr)) throw insImgsErr;
  }

  // Sync product_rooms
  const { error: delRoomsErr } = await client
    .from('product_rooms')
    .delete()
    .eq('product_id', savedId);
  if (delRoomsErr) throw delRoomsErr;

  if (input.room_ids.length > 0) {
    const rows = Array.from(new Set(input.room_ids)).map((room_id) => ({
      product_id: savedId!,
      room_id,
    }));
    const { error: insRoomsErr } = await client.from('product_rooms').insert(rows);
    if (insRoomsErr) throw insRoomsErr;
  }

  // Sync product_zones
  const { error: delZonesErr } = await client
    .from('product_zones')
    .delete()
    .eq('product_id', savedId);
  if (delZonesErr) throw delZonesErr;

  if (input.zone_ids.length > 0) {
    const rows = Array.from(new Set(input.zone_ids)).map((zone_id) => ({
      product_id: savedId!,
      zone_id,
    }));
    const { error: insZonesErr } = await client.from('product_zones').insert(rows);
    if (insZonesErr) throw insZonesErr;
  }

  const { data: refreshedRow, error: refetchErr } = await client
    .from('products')
    .select('*, product_rooms(room_id), product_zones(zone_id), product_images(*)')
    .eq('id', savedId!)
    .single();
  if (refetchErr || !refreshedRow) {
    throw refetchErr ?? new Error('Product saved but could not be re-read.');
  }
  return mapProductRow(refreshedRow as Record<string, unknown>);
}

export async function toggleProductField(
  productId: string,
  patch: Partial<Pick<Product, 'is_published' | 'is_featured' | 'in_stock'>>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('products').update(patch).eq('id', productId);
  if (error) throw error;
}

export async function updateProductInventory(
  productId: string,
  patch: { stock_quantity: number; in_stock?: boolean; is_published?: boolean }
): Promise<void> {
  const client = requireSupabase();
  const qty = Math.floor(Number(patch.stock_quantity));
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Stock quantity cannot be negative.');
  }
  const updatePayload: Record<string, unknown> = {
    stock_quantity: qty,
    in_stock: qty > 0 ? patch.in_stock ?? true : false,
  };
  if (patch.is_published !== undefined) {
    updatePayload.is_published = patch.is_published;
  }
  const { error } = await client.from('products').update(updatePayload).eq('id', productId);
  if (error) throw error;
}

export async function updateProductPricing(
  productId: string,
  input: {
    pricing_type: Product['pricing_type'];
    price_inr: number | null;
    starting_price_inr: number | null;
    original_price_inr: number | null;
    change_reason?: string;
  }
): Promise<void> {
  const client = requireSupabase();

  const fixed = input.pricing_type === 'fixed' ? input.price_inr : null;
  const starting = input.pricing_type === 'starting_from' ? input.starting_price_inr : null;
  const original = input.original_price_inr;

  if (fixed !== null && fixed < 0) throw new Error('Selling price cannot be negative.');
  if (starting !== null && starting < 0) throw new Error('Starting price cannot be negative.');
  if (original !== null && original < 0) throw new Error('Original MRP cannot be negative.');
  if (input.pricing_type === 'fixed' && (fixed === null || fixed <= 0)) {
    throw new Error('Enter a valid fixed selling price greater than zero.');
  }
  if (input.pricing_type === 'starting_from' && (starting === null || starting <= 0)) {
    throw new Error('Enter a valid starting price greater than zero.');
  }

  const { data: existing, error: fetchErr } = await client
    .from('products')
    .select('pricing_type, price_inr, starting_price_inr, original_price_inr')
    .eq('id', productId)
    .single();
  if (fetchErr) throw fetchErr;

  const newEffective = input.pricing_type === 'starting_from' ? starting : fixed;
  const prevEffective =
    existing.pricing_type === 'starting_from'
      ? existing.starting_price_inr
      : existing.price_inr;

  const discountPercent = calculateDiscountPercent(original, newEffective);

  const { error: updErr } = await client
    .from('products')
    .update({
      pricing_type: input.pricing_type,
      price_inr: fixed,
      starting_price_inr: starting,
      original_price_inr: original,
      discount_percent: discountPercent,
    })
    .eq('id', productId);
  if (updErr) throw updErr;

  const { data: authData } = await client.auth.getUser();
  const { error: histErr } = await client.from('product_price_history').insert({
    product_id: productId,
    previous_price_inr: prevEffective ?? null,
    new_price_inr: newEffective ?? null,
    previous_original_price_inr: existing.original_price_inr ?? null,
    new_original_price_inr: original ?? null,
    previous_pricing_type: existing.pricing_type ?? null,
    new_pricing_type: input.pricing_type,
    change_reason: input.change_reason?.trim() || 'Price Manager update',
    changed_by: authData.user?.id ?? null,
    changed_by_email: authData.user?.email ?? null,
  });
  if (histErr && !isSchemaMissingError(histErr)) throw histErr;
}

export async function fetchPriceHistory(productId?: string): Promise<ProductPriceHistory[]> {
  const client = requireSupabase();
  let query = client
    .from('product_price_history')
    .select('*')
    .order('created_at', { ascending: false });
  if (productId) {
    query = query.eq('product_id', productId);
  }
  const { data, error } = await query;
  if (error) {
    if (isSchemaMissingError(error)) return [];
    throw error;
  }
  return (data as ProductPriceHistory[]) ?? [];
}

export async function checkProductEnquiryCount(productId: string): Promise<number> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('enquiries')
    .select('id')
    .eq('product_id', productId);
  if (error) return 0;
  return (data ?? []).length;
}

export async function deleteProduct(productId: string): Promise<void> {
  const client = requireSupabase();
  // Safe delete: enquiries.product_id uses ON DELETE SET NULL so customer enquiries remain intact
  const { error } = await client.from('products').delete().eq('id', productId);
  if (error) throw error;
}

// ============================================================================
// Rooms & Zones (Admin CRUD + Dynamic Product Mapping)
// ============================================================================

export async function saveRoom(
  input: Omit<Room, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<Room> {
  const client = requireSupabase();
  const slug = slugify(input.slug || input.name) || `room-${Date.now()}`;
  const payload = {
    name: input.name.trim(),
    slug,
    short_description: input.short_description?.trim() || null,
    hero_image_url: input.hero_image_url?.trim() || null,
    is_placeholder_image: Boolean(input.is_placeholder_image),
    show_in_finder: input.show_in_finder,
    is_published: input.is_published,
    sort_order: input.sort_order,
  };

  if (input.id) {
    const { data, error } = await client
      .from('rooms')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Room;
  }

  const { data, error } = await client.from('rooms').insert(payload).select('*').single();
  if (error) throw error;
  return data as Room;
}

export async function deleteRoom(roomId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('rooms').delete().eq('id', roomId);
  if (error) throw error;
}

export async function saveRoomZone(
  input: Omit<RoomZone, 'id' | 'created_at' | 'updated_at'> & { id?: string },
  assignedProductIds?: string[]
): Promise<RoomZone> {
  const client = requireSupabase();
  const slug = slugify(input.slug || input.name) || `zone-${Date.now()}`;
  const payload = {
    room_id: input.room_id,
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || null,
    image_url: input.image_url?.trim() || null,
    is_placeholder_image: Boolean(input.is_placeholder_image),
    hotspot_x: Number(input.hotspot_x ?? 50),
    hotspot_y: Number(input.hotspot_y ?? 50),
    suggested_furniture_types: input.suggested_furniture_types.filter(Boolean),
    is_published: input.is_published,
    sort_order: input.sort_order,
  };

  let savedZone: RoomZone;
  if (input.id) {
    const { data, error } = await client
      .from('room_zones')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw error;
    savedZone = data as RoomZone;
  } else {
    const { data, error } = await client.from('room_zones').insert(payload).select('*').single();
    if (error) throw error;
    savedZone = data as RoomZone;
  }

  if (assignedProductIds) {
    const { error: delErr } = await client
      .from('product_zones')
      .delete()
      .eq('zone_id', savedZone.id);
    if (delErr) throw delErr;

    if (assignedProductIds.length > 0) {
      const rows = Array.from(new Set(assignedProductIds)).map((product_id) => ({
        product_id,
        zone_id: savedZone.id,
      }));
      const { error: insErr } = await client.from('product_zones').insert(rows);
      if (insErr) throw insErr;

      for (const product_id of Array.from(new Set(assignedProductIds))) {
        await client
          .from('product_rooms')
          .upsert({ product_id, room_id: savedZone.room_id }, { onConflict: 'product_id,room_id' });
      }
    }
  }

  return savedZone;
}

export async function deleteRoomZone(zoneId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('room_zones').delete().eq('id', zoneId);
  if (error) throw error;
}

export async function reorderZones(orderedZoneIds: string[]): Promise<void> {
  const client = requireSupabase();
  for (let i = 0; i < orderedZoneIds.length; i++) {
    const { error } = await client
      .from('room_zones')
      .update({ sort_order: i + 1 })
      .eq('id', orderedZoneIds[i]);
    if (error) throw error;
  }
}

// ============================================================================
// Portfolio Projects (Public & Admin with Ongoing / Completed / On Hold)
// ============================================================================

function mapProjectRow(row: Record<string, unknown>): Project {
  const r = row as unknown as Project & { project_images?: ProjectImage[] };
  const imgs = Array.isArray(r.project_images)
    ? [...r.project_images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    : [];
  return {
    ...r,
    category_id: r.category_id ?? null,
    start_date: r.start_date ?? null,
    project_status: (r.project_status as ProjectLifecycleStatus) || 'completed',
    furniture_used: Array.isArray(r.furniture_used) ? r.furniture_used : [],
    highlights: Array.isArray(r.highlights) ? r.highlights : [],
    images: imgs,
  };
}

export async function fetchProjects(options?: {
  includeDrafts?: boolean;
}): Promise<{ projects: Project[]; schemaMissing: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return { projects: [], schemaMissing: false };
  }

  let query = supabase
    .from('projects')
    .select('*, project_images(*)')
    .order('is_featured', { ascending: false })
    .order('completed_on', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (!options?.includeDrafts) {
    query = query.eq('status', 'published');
  }

  const { data, error } = await query;
  if (error) {
    if (isSchemaMissingError(error)) {
      return { projects: [], schemaMissing: true };
    }
    throw error;
  }

  const mapped = (data ?? []).map((row) => mapProjectRow(row as Record<string, unknown>));
  // Sort newest first by completed_on or created_at while preserving featured boost on homepage
  mapped.sort((a, b) => {
    const da = a.completed_on || a.created_at || '';
    const db = b.completed_on || b.created_at || '';
    return db.localeCompare(da);
  });

  return { projects: mapped, schemaMissing: false };
}

export async function fetchProjectBySlug(slugOrId: string): Promise<Project | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const res = await supabase
    .from('projects')
    .select('*, project_images(*)')
    .eq('slug', slugOrId)
    .maybeSingle();

  if (res.error) {
    if (isSchemaMissingError(res.error)) return null;
    throw res.error;
  }

  let row = res.data;
  if (!row && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(slugOrId)) {
    const byId = await supabase
      .from('projects')
      .select('*, project_images(*)')
      .eq('id', slugOrId)
      .maybeSingle();
    if (byId.error) throw byId.error;
    row = byId.data;
  }

  if (!row) return null;
  return mapProjectRow(row as Record<string, unknown>);
}

export interface SaveProjectInput {
  id?: string;
  title: string;
  slug?: string;
  room_category: string;
  category_id?: string | null;
  room_id: string | null;
  client_label: string | null;
  location: string | null;
  short_description: string | null;
  description: string | null;
  furniture_used: string[];
  highlights: string[];
  cover_image_url: string;
  before_image_url: string | null;
  after_image_url: string | null;
  start_date?: string | null;
  completed_on: string | null;
  project_status?: ProjectLifecycleStatus;
  is_featured: boolean;
  status: Project['status'];
  sort_order?: number;
  images: Array<{
    image_url: string;
    caption: string | null;
    alt_text: string | null;
    image_role: ProjectImage['image_role'];
  }>;
}

export async function saveProject(input: SaveProjectInput): Promise<Project> {
  const client = requireSupabase();
  const baseSlug = slugify(input.slug || input.title) || `project-${Date.now()}`;
  const uniqueSlug = input.id
    ? baseSlug
    : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const payload = {
    title: input.title.trim(),
    slug: uniqueSlug,
    room_category: input.room_category.trim(),
    category_id: input.category_id || null,
    room_id: input.room_id || null,
    client_label: input.client_label?.trim() || null,
    location: input.location?.trim() || null,
    short_description: input.short_description?.trim() || null,
    description: input.description?.trim() || null,
    furniture_used: input.furniture_used.filter(Boolean),
    highlights: input.highlights.filter(Boolean),
    cover_image_url: input.cover_image_url.trim(),
    before_image_url: input.before_image_url?.trim() || null,
    after_image_url: input.after_image_url?.trim() || null,
    start_date: input.start_date || null,
    completed_on: input.completed_on || null,
    project_status: input.project_status || 'completed',
    is_featured: input.is_featured,
    status: input.status,
    sort_order: input.sort_order ?? 0,
  };

  let projectId = input.id;
  if (input.id) {
    const { data, error } = await client
      .from('projects')
      .update(payload)
      .eq('id', input.id)
      .select('id')
      .single();
    if (error) throw error;
    projectId = data.id;
  } else {
    const { data, error } = await client.from('projects').insert(payload).select('id').single();
    if (error) throw error;
    projectId = data.id;
  }

  const { error: delImgErr } = await client
    .from('project_images')
    .delete()
    .eq('project_id', projectId);
  if (delImgErr) throw delImgErr;

  if (input.images.length > 0) {
    const imageRows = input.images
      .filter((img) => img.image_url.trim())
      .map((img, idx) => ({
        project_id: projectId!,
        image_url: img.image_url.trim(),
        caption: img.caption?.trim() || null,
        alt_text: img.alt_text?.trim() || null,
        image_role: img.image_role || 'gallery',
        sort_order: idx + 1,
      }));
    if (imageRows.length > 0) {
      const { error: insImgErr } = await client.from('project_images').insert(imageRows);
      if (insImgErr) throw insImgErr;
    }
  }

  const { data: savedRow, error: refetchErr } = await client
    .from('projects')
    .select('*, project_images(*)')
    .eq('id', projectId!)
    .single();
  if (refetchErr || !savedRow) {
    throw refetchErr ?? new Error('Project saved but could not be retrieved.');
  }
  return mapProjectRow(savedRow as Record<string, unknown>);
}

export async function updateProjectQuickFields(
  projectId: string,
  patch: Partial<Pick<Project, 'project_status' | 'status' | 'is_featured'>>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('projects').update(patch).eq('id', projectId);
  if (error) throw error;
}

export async function deleteProject(projectId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('projects').delete().eq('id', projectId);
  if (error) throw error;
}

// ============================================================================
// Customer Reviews
// ============================================================================

export async function fetchReviews(options?: {
  includeAll?: boolean;
}): Promise<{ reviews: Review[]; schemaMissing: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return { reviews: [], schemaMissing: false };
  }

  let query = supabase
    .from('reviews')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (!options?.includeAll) {
    query = query.eq('status', 'approved');
  }

  const { data, error } = await query;
  if (error) {
    if (isSchemaMissingError(error)) {
      return { reviews: [], schemaMissing: true };
    }
    throw error;
  }

  return { reviews: (data as Review[]) ?? [], schemaMissing: false };
}

export async function submitPublicReview(input: {
  customer_name: string;
  has_name_consent: boolean;
  location?: string;
  project_or_category?: string;
  review_text: string;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reviews').insert({
    customer_name: input.customer_name.trim(),
    has_name_consent: input.has_name_consent,
    location: input.location?.trim() || null,
    project_or_category: input.project_or_category?.trim() || null,
    review_text: input.review_text.trim(),
    review_date: new Date().toISOString().slice(0, 10),
    status: 'pending',
    is_featured: false,
    show_on_homepage: false,
  });
  if (error) throw error;
}

export async function saveAdminReview(
  input: Omit<Review, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<Review> {
  const client = requireSupabase();
  const payload = {
    customer_name: input.customer_name.trim(),
    has_name_consent: input.has_name_consent,
    location: input.location?.trim() || null,
    project_or_category: input.project_or_category?.trim() || null,
    review_text: input.review_text.trim(),
    photo_url: input.photo_url?.trim() || null,
    review_date: input.review_date || null,
    status: input.status,
    is_featured: input.is_featured,
    show_on_homepage: input.show_on_homepage,
    sort_order: input.sort_order ?? 0,
  };

  if (input.id) {
    const { data, error } = await client
      .from('reviews')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Review;
  }

  const { data, error } = await client.from('reviews').insert(payload).select('*').single();
  if (error) throw error;
  return data as Review;
}

export async function updateReviewModeration(
  reviewId: string,
  patch: Partial<{
    status: ReviewStatus;
    is_featured: boolean;
    show_on_homepage: boolean;
    sort_order: number;
  }>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reviews').update(patch).eq('id', reviewId);
  if (error) throw error;
}

export async function deleteReview(reviewId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reviews').delete().eq('id', reviewId);
  if (error) throw error;
}

// ============================================================================
// Enquiries
// ============================================================================

export async function uploadEnquiryReferencePhoto(file: File): Promise<string> {
  const client = requireSupabase();
  const optimized = await optimizeImageFile(file, { maxWidth: 1600, quality: 0.84 });
  const ext = optimized.file.name.split('.').pop()?.toLowerCase() || 'webp';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await client.storage
    .from('enquiry-references')
    .upload(path, optimized.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: optimized.mimeType,
    });

  if (error) throw error;
  return `enquiry-references:${path}`;
}

export async function resolveEnquiryReferenceUrl(storedValue: string | null): Promise<string | null> {
  if (!storedValue) return null;
  if (storedValue.startsWith('http://') || storedValue.startsWith('https://')) {
    return storedValue;
  }
  if (storedValue.startsWith('enquiry-references:') && supabase) {
    const path = storedValue.replace('enquiry-references:', '');
    const { data, error } = await supabase.storage
      .from('enquiry-references')
      .createSignedUrl(path, 3600);
    if (!error && data?.signedUrl) return data.signedUrl;
  }
  return null;
}

export interface SubmitEnquiryInput {
  enquiry_type: string;
  customer_name: string;
  phone: string;
  email?: string;
  room_id?: string | null;
  room_name?: string | null;
  zone_id?: string | null;
  zone_name?: string | null;
  product_id?: string | null;
  product_name?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  dimensions?: string;
  material_preference?: string;
  budget_range?: string;
  message?: string;
  reference_image_url?: string | null;
  whatsapp_message: string;
}

export async function submitEnquiry(input: SubmitEnquiryInput): Promise<{ id: string }> {
  const client = requireSupabase();
  const generatedId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const { error } = await client.from('enquiries').insert({
    id: generatedId,
    enquiry_type: input.enquiry_type || 'custom_furniture',
    customer_name: input.customer_name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    room_id: input.room_id || null,
    room_name: input.room_name || null,
    zone_id: input.zone_id || null,
    zone_name: input.zone_name || null,
    product_id: input.product_id || null,
    product_name: input.product_name || null,
    project_id: input.project_id || null,
    project_name: input.project_name || null,
    dimensions: input.dimensions?.trim() || null,
    material_preference: input.material_preference?.trim() || null,
    budget_range: input.budget_range?.trim() || null,
    message: input.message?.trim() || null,
    reference_image_url: input.reference_image_url || null,
    whatsapp_message: input.whatsapp_message,
    status: 'new',
    internal_notes: null,
  });

  if (error) throw error;
  return { id: generatedId };
}

export async function fetchEnquiries(): Promise<Enquiry[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Enquiry[]) ?? [];
}

export async function updateEnquiry(
  id: string,
  patch: { status?: EnquiryStatus; internal_notes?: string | null }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('enquiries').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteEnquiry(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('enquiries').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// Media Library
// ============================================================================

export async function fetchMediaAssets(category?: string): Promise<MediaAsset[]> {
  const client = requireSupabase();
  let query = client
    .from('media_assets')
    .select('*')
    .order('created_at', { ascending: false });
  if (category && category !== 'all') {
    query = query.eq('category', category);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data as MediaAsset[]) ?? [];
}

export async function uploadMediaAsset(
  file: File,
  options?: { category?: string; altText?: string }
): Promise<MediaAsset> {
  const client = requireSupabase();
  const category = options?.category || 'general';
  const optimized = await optimizeImageFile(file, { maxWidth: 1920, quality: 0.86 });
  const ext = optimized.file.name.split('.').pop()?.toLowerCase() || 'webp';
  const storagePath = `${category}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadErr } = await client.storage
    .from('kjl-media')
    .upload(storagePath, optimized.file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: optimized.mimeType,
    });

  if (uploadErr) throw uploadErr;

  const { data: pubData } = client.storage.from('kjl-media').getPublicUrl(storagePath);
  const { data: authData } = await client.auth.getUser();

  const { data, error: insertErr } = await client
    .from('media_assets')
    .insert({
      storage_bucket: 'kjl-media',
      storage_path: storagePath,
      public_url: pubData.publicUrl,
      file_name: optimized.file.name,
      category,
      alt_text: options?.altText?.trim() || file.name.replace(/\.[^.]+$/, ''),
      width: optimized.width || null,
      height: optimized.height || null,
      file_size_bytes: optimized.optimizedBytes,
      mime_type: optimized.mimeType,
      created_by: authData.user?.id ?? null,
    })
    .select('*')
    .single();

  if (insertErr) throw insertErr;
  return data as MediaAsset;
}

export async function updateMediaAssetMeta(
  id: string,
  patch: { alt_text?: string | null; category?: string }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('media_assets').update(patch).eq('id', id);
  if (error) throw error;
}

export async function getMediaUsage(publicUrl: string): Promise<string[]> {
  const client = requireSupabase();
  const usedIn: string[] = [];

  const [prodRes, roomRes, zoneRes, projRes, projImgRes, revRes, secRes] = await Promise.all([
    client.from('products').select('name, image_url, gallery_urls'),
    client.from('rooms').select('name, hero_image_url'),
    client.from('room_zones').select('name, image_url'),
    client.from('projects').select('title, cover_image_url, before_image_url, after_image_url'),
    client.from('project_images').select('project_id, image_url'),
    client.from('reviews').select('customer_name, photo_url'),
    client.from('homepage_sections').select('label, image_url'),
  ]);

  for (const p of (prodRes.data ?? []) as Array<{
    name: string;
    image_url: string;
    gallery_urls?: string[];
  }>) {
    if (p.image_url === publicUrl || (p.gallery_urls ?? []).includes(publicUrl)) {
      usedIn.push(`Product: ${p.name}`);
    }
  }
  for (const r of (roomRes.data ?? []) as Array<{ name: string; hero_image_url?: string }>) {
    if (r.hero_image_url === publicUrl) usedIn.push(`Room: ${r.name}`);
  }
  for (const z of (zoneRes.data ?? []) as Array<{ name: string; image_url?: string }>) {
    if (z.image_url === publicUrl) usedIn.push(`Zone: ${z.name}`);
  }
  for (const pr of (projRes.data ?? []) as Array<{
    title: string;
    cover_image_url: string;
    before_image_url?: string;
    after_image_url?: string;
  }>) {
    if (
      pr.cover_image_url === publicUrl ||
      pr.before_image_url === publicUrl ||
      pr.after_image_url === publicUrl
    ) {
      usedIn.push(`Project: ${pr.title}`);
    }
  }
  for (const pi of (projImgRes.data ?? []) as Array<{ image_url: string }>) {
    if (pi.image_url === publicUrl) usedIn.push('Project gallery image');
  }
  for (const rv of (revRes.data ?? []) as Array<{ customer_name: string; photo_url?: string }>) {
    if (rv.photo_url === publicUrl) usedIn.push(`Review: ${rv.customer_name}`);
  }
  for (const sc of (secRes.data ?? []) as Array<{ label: string; image_url?: string }>) {
    if (sc.image_url === publicUrl) usedIn.push(`Homepage: ${sc.label}`);
  }

  return usedIn;
}

export async function replaceMediaAsset(asset: MediaAsset, newFile: File): Promise<MediaAsset> {
  const client = requireSupabase();
  const optimized = await optimizeImageFile(newFile, { maxWidth: 1920, quality: 0.86 });
  const ext = optimized.file.name.split('.').pop()?.toLowerCase() || 'webp';
  const newPath = `${asset.category}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: upErr } = await client.storage
    .from(asset.storage_bucket)
    .upload(newPath, optimized.file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: optimized.mimeType,
    });
  if (upErr) throw upErr;

  const { data: pubData } = client.storage.from(asset.storage_bucket).getPublicUrl(newPath);
  const oldUrl = asset.public_url;
  const newUrl = pubData.publicUrl;

  const { data: updated, error: updErr } = await client
    .from('media_assets')
    .update({
      storage_path: newPath,
      public_url: newUrl,
      file_name: optimized.file.name,
      width: optimized.width || null,
      height: optimized.height || null,
      file_size_bytes: optimized.optimizedBytes,
      mime_type: optimized.mimeType,
    })
    .eq('id', asset.id)
    .select('*')
    .single();
  if (updErr) throw updErr;

  await Promise.all([
    client.from('products').update({ image_url: newUrl }).eq('image_url', oldUrl),
    client.from('product_images').update({ image_url: newUrl }).eq('image_url', oldUrl),
    client.from('rooms').update({ hero_image_url: newUrl }).eq('hero_image_url', oldUrl),
    client.from('room_zones').update({ image_url: newUrl }).eq('image_url', oldUrl),
    client.from('projects').update({ cover_image_url: newUrl }).eq('cover_image_url', oldUrl),
    client.from('projects').update({ before_image_url: newUrl }).eq('before_image_url', oldUrl),
    client.from('projects').update({ after_image_url: newUrl }).eq('after_image_url', oldUrl),
    client.from('project_images').update({ image_url: newUrl }).eq('image_url', oldUrl),
    client.from('reviews').update({ photo_url: newUrl }).eq('photo_url', oldUrl),
    client.from('homepage_sections').update({ image_url: newUrl }).eq('image_url', oldUrl),
  ]);

  await client.storage.from(asset.storage_bucket).remove([asset.storage_path]);
  return updated as MediaAsset;
}

export async function deleteMediaAsset(asset: MediaAsset): Promise<void> {
  const client = requireSupabase();
  if (asset.storage_bucket && asset.storage_path) {
    await client.storage.from(asset.storage_bucket).remove([asset.storage_path]);
  }
  const { error } = await client.from('media_assets').delete().eq('id', asset.id);
  if (error) throw error;
}

// ============================================================================
// Homepage Sections, Business Settings, Admin Auth & Dashboard Metrics
// ============================================================================

export async function saveHomepageSections(sections: HomepageSection[]): Promise<void> {
  const client = requireSupabase();
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const { error } = await client
      .from('homepage_sections')
      .upsert(
        {
          section_key: s.section_key,
          label: s.label,
          is_enabled: s.is_enabled,
          sort_order: i + 1,
          eyebrow: s.eyebrow,
          headline: s.headline,
          subheadline: s.subheadline,
          description: s.description,
          primary_cta_label: s.primary_cta_label,
          primary_cta_href: s.primary_cta_href,
          secondary_cta_label: s.secondary_cta_label,
          secondary_cta_href: s.secondary_cta_href,
          image_url: s.image_url,
          gallery_images: s.gallery_images ?? [],
          config: s.config ?? {},
        },
        { onConflict: 'section_key' }
      );
    if (error) throw error;
  }
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<BusinessSettings> {
  const client = requireSupabase();
  const payload = {
    id: 1,
    business_name: settings.business_name.trim(),
    heritage_statement: settings.heritage_statement.trim(),
    founded_year: Number(settings.founded_year) || 1986,
    logo_url: settings.logo_url || '/flogo.png',
    tagline: settings.tagline.trim(),
    about_heading: settings.about_heading,
    about_body: settings.about_body,
    business_history: settings.business_history,
    phone: settings.phone,
    whatsapp_number: settings.whatsapp_number,
    email: settings.email,
    secondary_email: settings.secondary_email,
    address: settings.address,
    opening_hours: settings.opening_hours,
    social_links: settings.social_links ?? {},
    footer_content: settings.footer_content,
    craftsmanship_pillars: settings.craftsmanship_pillars ?? [],
    legacy_milestones: settings.legacy_milestones ?? [],
    promo_banner_enabled: Boolean(settings.promo_banner_enabled),
    promo_banner_text: settings.promo_banner_text?.trim() || null,
    promo_banner_cta_label: settings.promo_banner_cta_label?.trim() || null,
    promo_banner_cta_href: settings.promo_banner_cta_href?.trim() || null,
    show_portfolio_public: settings.show_portfolio_public !== false,
    show_catalogue_public: settings.show_catalogue_public !== false,
  };

  const { data, error } = await client
    .from('business_settings')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw error;
  return data as BusinessSettings;
}

export async function fetchAdminProfile(
  userId: string
): Promise<{ profile: AdminUser | null; schemaMissing: boolean }> {
  if (!isSupabaseConfigured || !supabase) return { profile: null, schemaMissing: false };
  const { data, error } = await supabase
    .from('admin_users')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) return { profile: null, schemaMissing: true };
    throw error;
  }
  return { profile: (data as AdminUser | null) ?? null, schemaMissing: false };
}

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const client = requireSupabase();
  const [prodsRes, furnCatsRes, projCatsRes, projsRes, revsRes, enqRes] = await Promise.all([
    client.from('products').select('id, is_published, is_featured, in_stock, stock_quantity'),
    client.from('furniture_categories').select('id'),
    client.from('project_categories').select('id'),
    client.from('projects').select('id, status, project_status, is_featured'),
    client.from('reviews').select('id, status'),
    client.from('enquiries').select('id, status'),
  ]);

  const prods = (prodsRes.data ?? []) as Array<{
    id: string;
    is_published?: boolean;
    is_featured?: boolean;
    in_stock?: boolean;
    stock_quantity?: number;
  }>;
  const furnCats = (furnCatsRes.data ?? []) as Array<{ id: string }>;
  const projCats = (projCatsRes.data ?? []) as Array<{ id: string }>;
  const projs = (projsRes.data ?? []) as Array<{
    id: string;
    status: string;
    project_status?: string;
    is_featured: boolean;
  }>;
  const revs = (revsRes.data ?? []) as Array<{ id: string; status: string }>;
  const enqs = (enqRes.data ?? []) as Array<{ id: string; status: string }>;

  const outOfStockProducts = prods.filter(
    (p) => p.in_stock === false || (typeof p.stock_quantity === 'number' && p.stock_quantity <= 0)
  ).length;

  return {
    totalProducts: prods.length,
    activeProducts: prods.filter((p) => p.is_published !== false).length,
    outOfStockProducts,
    totalCategories: furnCats.length + projCats.length,
    totalProjects: projs.length,
    ongoingProjects: projs.filter((p) => p.project_status === 'ongoing').length,
    completedProjects: projs.filter(
      (p) => !p.project_status || p.project_status === 'completed'
    ).length,
    draftProjects: projs.filter((p) => p.status !== 'published').length,
    featuredProjects: projs.filter((p) => p.is_featured).length,
    approvedReviews: revs.filter((r) => r.status === 'approved').length,
    pendingReviews: revs.filter((r) => r.status === 'pending').length,
    newEnquiries: enqs.filter((e) => e.status === 'new').length,
  };
}

// ============================================================================
// Social Media Links (Dynamic Platform Profiles & Display Order)
// ============================================================================

export async function fetchSocialMediaLinks(includeInactive = true): Promise<SocialMediaLink[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  let query = supabase
    .from('social_media_links')
    .select('*')
    .order('display_order', { ascending: true });
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;
  if (error) {
    if (isSchemaMissingError(error)) return [];
    throw error;
  }
  return (data as SocialMediaLink[]) ?? [];
}

export async function saveSocialMediaLinks(
  entries: SocialMediaLink[]
): Promise<SocialMediaLink[]> {
  const client = requireSupabase();
  const payload = entries.map((item, idx) => {
    const trimmedUrl = item.profile_url?.trim() || '';
    if (trimmedUrl && !isValidSocialUrl(trimmedUrl)) {
      throw new Error(
        `Invalid URL for ${item.platform}. URLs must start with http:// or https://.`
      );
    }
    return {
      platform: item.platform,
      username: item.username?.trim() || null,
      profile_url: trimmedUrl || null,
      is_active: Boolean(item.is_active && trimmedUrl),
      display_order: Math.max(1, Number(item.display_order) || idx + 1),
    };
  });

  const { data, error } = await client
    .from('social_media_links')
    .upsert(payload, { onConflict: 'platform' })
    .select('*')
    .order('display_order', { ascending: true });

  if (error) throw error;
  return (data as SocialMediaLink[]) ?? [];
}

export async function deleteSocialMediaLink(platform: SocialPlatform): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('social_media_links').delete().eq('platform', platform);
  if (error) throw error;
}
