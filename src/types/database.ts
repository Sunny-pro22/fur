export type PricingType = 'fixed' | 'starting_from' | 'on_request';
export type ProjectStatus = 'draft' | 'published';
export type ProjectLifecycleStatus = 'ongoing' | 'completed' | 'on_hold';
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden';
export type EnquiryStatus =
  | 'new'
  | 'contacted'
  | 'in_discussion'
  | 'quotation_sent'
  | 'converted'
  | 'completed'
  | 'closed';
export type AdminRole = 'owner' | 'admin' | 'editor';
export type SocialPlatform = 'instagram' | 'facebook' | 'pinterest' | 'linkedin' | 'x' | 'youtube';

export interface SocialMediaLink {
  id?: string;
  platform: SocialPlatform;
  username: string | null;
  profile_url: string | null;
  is_active: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  pinterest?: string;
  youtube?: string;
  linkedin?: string;
}

export interface LegacyMilestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  image_url: string;
}

export interface CraftsmanshipPillar {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
}

export interface BusinessSettings {
  id: number;
  business_name: string;
  heritage_statement: string;
  founded_year: number;
  logo_url: string | null;
  tagline: string;
  about_heading: string | null;
  about_body: string | null;
  business_history: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  email: string | null;
  secondary_email: string | null;
  address: string | null;
  opening_hours: string | null;
  social_links: SocialLinks;
  footer_content: string | null;
  craftsmanship_pillars: CraftsmanshipPillar[];
  legacy_milestones: LegacyMilestone[];
  promo_banner_enabled: boolean;
  promo_banner_text: string | null;
  promo_banner_cta_label: string | null;
  promo_banner_cta_href: string | null;
  show_portfolio_public: boolean;
  show_catalogue_public: boolean;
  updated_at?: string;
}

export interface HomepageSection {
  id: string;
  section_key: string;
  label: string;
  is_enabled: boolean;
  sort_order: number;
  eyebrow: string | null;
  headline: string | null;
  subheadline: string | null;
  description: string | null;
  primary_cta_label: string | null;
  primary_cta_href: string | null;
  secondary_cta_label: string | null;
  secondary_cta_href: string | null;
  image_url: string | null;
  gallery_images: string[];
  config: Record<string, unknown>;
  updated_at?: string;
}

export interface FurnitureCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Room {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  hero_image_url: string | null;
  is_placeholder_image: boolean;
  show_in_finder: boolean;
  is_published: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface RoomZone {
  id: string;
  room_id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_placeholder_image: boolean;
  hotspot_x: number;
  hotspot_y: number;
  suggested_furniture_types: string[];
  is_published: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface RoomWithZones extends Room {
  zones: RoomZone[];
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  caption: string | null;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
  created_at?: string;
}

export interface ProductPriceHistory {
  id: string;
  product_id: string;
  previous_price_inr: number | null;
  new_price_inr: number | null;
  previous_original_price_inr: number | null;
  new_original_price_inr: number | null;
  previous_pricing_type: string | null;
  new_pricing_type: string | null;
  change_reason: string | null;
  changed_by: string | null;
  changed_by_email: string | null;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  category_id: string | null;
  subcategory: string | null;
  furniture_type: string | null;
  pricing_type: PricingType;
  price_inr: number | null;
  starting_price_inr: number | null;
  original_price_inr: number | null;
  discount_percent: number;
  stock_quantity: number;
  sku: string | null;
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
  is_placeholder_image: boolean;
  in_stock: boolean;
  primary_room_id: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  images?: ProductImage[];
}

export interface ProductWithRelations extends Product {
  room_ids: string[];
  zone_ids: string[];
  rooms?: Room[];
  zones?: RoomZone[];
}

export interface ProjectImage {
  id: string;
  project_id: string;
  image_url: string;
  caption: string | null;
  alt_text: string | null;
  image_role: 'gallery' | 'before' | 'after' | 'detail';
  sort_order: number;
  created_at?: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  room_category: string;
  category_id: string | null;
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
  start_date: string | null;
  completed_on: string | null;
  project_status: ProjectLifecycleStatus;
  is_featured: boolean;
  status: ProjectStatus;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  images?: ProjectImage[];
}

export interface Review {
  id: string;
  customer_name: string;
  has_name_consent: boolean;
  location: string | null;
  project_or_category: string | null;
  review_text: string;
  photo_url: string | null;
  review_date: string | null;
  status: ReviewStatus;
  is_featured: boolean;
  show_on_homepage: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Enquiry {
  id: string;
  enquiry_type: string;
  customer_name: string;
  phone: string;
  email: string | null;
  room_id: string | null;
  room_name: string | null;
  zone_id: string | null;
  zone_name: string | null;
  product_id: string | null;
  product_name: string | null;
  project_id: string | null;
  project_name: string | null;
  dimensions: string | null;
  material_preference: string | null;
  budget_range: string | null;
  message: string | null;
  reference_image_url: string | null;
  whatsapp_message: string | null;
  status: EnquiryStatus;
  internal_notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MediaAsset {
  id: string;
  storage_bucket: string;
  storage_path: string;
  public_url: string;
  file_name: string;
  category: string;
  alt_text: string | null;
  width: number | null;
  height: number | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  created_by: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminUser {
  user_id: string;
  email: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at?: string;
}

export interface DashboardMetrics {
  totalProducts: number;
  activeProducts: number;
  outOfStockProducts: number;
  totalCategories: number;
  totalProjects: number;
  ongoingProjects: number;
  completedProjects: number;
  draftProjects: number;
  featuredProjects: number;
  approvedReviews: number;
  pendingReviews: number;
  newEnquiries: number;
}
