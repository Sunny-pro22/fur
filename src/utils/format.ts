import type { Product, ProjectLifecycleStatus } from '../types/database';

export function formatINR(value: number | null | undefined): string {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function getEffectiveSellingPrice(
  product: Pick<Product, 'pricing_type' | 'price_inr' | 'starting_price_inr'>
): number | null {
  if (product.pricing_type === 'fixed' && product.price_inr && product.price_inr > 0) {
    return product.price_inr;
  }
  if (
    product.pricing_type === 'starting_from' &&
    product.starting_price_inr &&
    product.starting_price_inr > 0
  ) {
    return product.starting_price_inr;
  }
  if (product.price_inr && product.price_inr > 0 && product.pricing_type !== 'on_request') {
    return product.price_inr;
  }
  return null;
}

export function calculateDiscountPercent(
  originalPrice: number | null | undefined,
  sellingPrice: number | null | undefined
): number {
  const orig = Number(originalPrice);
  const sell = Number(sellingPrice);
  if (!Number.isFinite(orig) || !Number.isFinite(sell) || orig <= 0 || sell <= 0 || orig <= sell) {
    return 0;
  }
  const pct = Math.round(((orig - sell) / orig) * 100);
  return Math.min(99, Math.max(0, pct));
}

export function formatPricing(
  product: Pick<Product, 'pricing_type' | 'price_inr' | 'starting_price_inr'>
): string {
  if (product.pricing_type === 'fixed' && product.price_inr && product.price_inr > 0) {
    return formatINR(product.price_inr);
  }
  if (
    product.pricing_type === 'starting_from' &&
    product.starting_price_inr &&
    product.starting_price_inr > 0
  ) {
    return `Starting from ${formatINR(product.starting_price_inr)}`;
  }
  if (product.price_inr && product.price_inr > 0 && product.pricing_type !== 'on_request') {
    return formatINR(product.price_inr);
  }
  return 'Price on Request';
}

export function formatProjectStatusLabel(status: ProjectLifecycleStatus | string | undefined): string {
  if (status === 'ongoing') return 'Ongoing';
  if (status === 'on_hold') return 'On Hold';
  return 'Completed';
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function cleanPhoneDigits(phone: string | null | undefined): string {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits || '919152971707';
}

export function buildWhatsAppUrl(whatsappNumber: string | null | undefined, message: string): string {
  const num = cleanPhoneDigits(whatsappNumber);
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export interface EnquiryWhatsAppPayload {
  customerName?: string;
  roomName?: string | null;
  zoneName?: string | null;
  productName?: string | null;
  projectName?: string | null;
  dimensions?: string | null;
  materialPreference?: string | null;
  budgetRange?: string | null;
  message?: string | null;
}

export function buildEnquiryWhatsAppMessage(payload: EnquiryWhatsAppPayload): string {
  const lines: string[] = ['Hello KJL Furniture,'];

  if (payload.roomName && payload.zoneName) {
    lines.push(`I am exploring furniture for: ${payload.roomName} — ${payload.zoneName}.`);
  } else if (payload.roomName) {
    lines.push(`I am exploring furniture for: ${payload.roomName}.`);
  }

  if (payload.productName) {
    lines.push(`Furniture piece: ${payload.productName}`);
  }
  if (payload.projectName) {
    lines.push(`Project reference: ${payload.projectName}`);
  }
  if (payload.dimensions) {
    lines.push(`Approximate dimensions: ${payload.dimensions}`);
  }
  if (payload.materialPreference) {
    lines.push(`Material / finish preference: ${payload.materialPreference}`);
  }
  if (payload.budgetRange) {
    lines.push(`Budget range: ${payload.budgetRange}`);
  }
  if (payload.message) {
    lines.push(`Notes: ${payload.message}`);
  }
  if (payload.customerName) {
    lines.push(`Name: ${payload.customerName}`);
  }

  return lines.join('\n');
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
