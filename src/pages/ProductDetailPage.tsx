import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, Check, Share2, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useShortlist } from '../context/ShortlistContext';
import { useProducts } from '../hooks/useCatalog';
import { fetchProductBySlug } from '../lib/api';
import {
  buildEnquiryWhatsAppMessage,
  buildWhatsAppUrl,
  calculateDiscountPercent,
  formatINR,
  formatPricing,
  getEffectiveSellingPrice,
} from '../utils/format';
import type { ProductWithRelations } from '../types/database';
import PageMeta from '../components/PageMeta';
import ProductCard from '../components/ProductCard';
import WhatsAppIcon from '../components/WhatsAppIcon';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { rooms, settings } = useSite();
  const { products } = useProducts(false);
  const { isSaved, toggleSaved } = useShortlist();

  const [product, setProduct] = useState<ProductWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const contextRoomSlug = searchParams.get('room') || '';
  const contextZoneSlug = searchParams.get('zone') || '';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActivePhotoIdx(0);
    if (!slug) {
      setProduct(null);
      setLoading(false);
      return;
    }

    fetchProductBySlug(slug)
      .then((res) => {
        if (active) setProduct(res);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const photos = useMemo(() => {
    if (!product) return [];
    const relational = (product.images ?? []).map((img) => img.image_url);
    const unique = new Set<string>([
      product.image_url,
      ...relational,
      ...(product.gallery_urls ?? []),
    ]);
    return Array.from(unique).filter(Boolean);
  }, [product]);

  const linkedRooms = useMemo(() => {
    if (!product) return [];
    return rooms.filter(
      (r) =>
        product.room_ids.includes(r.id) ||
        product.primary_room_id === r.id ||
        r.name.toLowerCase() === product.category.toLowerCase()
    );
  }, [product, rooms]);

  const linkedZones = useMemo(() => {
    if (!product) return [];
    const list: Array<{ roomSlug: string; roomName: string; zoneId: string; zoneSlug: string; zoneName: string }> = [];
    for (const room of rooms) {
      for (const zone of room.zones) {
        if (product.zone_ids.includes(zone.id)) {
          list.push({
            roomSlug: room.slug,
            roomName: room.name,
            zoneId: zone.id,
            zoneSlug: zone.slug,
            zoneName: zone.name,
          });
        }
      }
    }
    return list;
  }, [product, rooms]);

  const contextRoom = useMemo(
    () =>
      rooms.find((r) => r.slug === contextRoomSlug || r.id === contextRoomSlug) ??
      linkedRooms[0] ??
      null,
    [rooms, contextRoomSlug, linkedRooms]
  );

  const contextZone = useMemo(() => {
    if (contextRoom && contextZoneSlug) {
      return (
        contextRoom.zones.find(
          (z) => z.slug === contextZoneSlug || z.id === contextZoneSlug
        ) ?? null
      );
    }
    if (linkedZones.length > 0 && contextRoom) {
      const firstInRoom = linkedZones.find((lz) => lz.roomSlug === contextRoom.slug);
      if (firstInRoom) {
        return contextRoom.zones.find((z) => z.id === firstInRoom.zoneId) ?? null;
      }
    }
    return null;
  }, [contextRoom, contextZoneSlug, linkedZones]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 3);
  }, [products, product]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share && product) {
      try {
        await navigator.share({
          title: product.name,
          text: `${product.name} — ${settings.business_name}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(false);
    }
  };

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <p>Loading furniture piece details…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <h2>Furniture Piece Not Found</h2>
            <p>This piece may have been unpublished or moved. Explore the full collection instead.</p>
            <Link to="/furniture" className="btn btn--walnut">
              Back to Furniture Catalogue
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const enquiryParams = new URLSearchParams();
  if (contextRoom) enquiryParams.set('room', contextRoom.id);
  if (contextZone) enquiryParams.set('zone', contextZone.id);
  enquiryParams.set('product', product.id);
  enquiryParams.set('productName', product.name);

  const enquireHref = `/custom-enquiry?${enquiryParams.toString()}`;
  const customDimensionsHref = `/custom-enquiry?${enquiryParams.toString()}&custom=1`;

  const waPricingUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    buildEnquiryWhatsAppMessage({
      roomName: contextRoom?.name ?? product.category,
      zoneName: contextZone?.name ?? null,
      productName: product.name,
      message: `Could you please share pricing and lead time details for "${product.name}"?`,
    })
  );

  const saved = isSaved(product.id);
  const activePhoto = photos[activePhotoIdx] || product.image_url;
  const sellingPrice = getEffectiveSellingPrice(product);
  const discountPercent =
    product.discount_percent && product.discount_percent > 0
      ? product.discount_percent
      : calculateDiscountPercent(product.original_price_inr, sellingPrice);
  const hasOriginalMrp =
    product.original_price_inr !== null &&
    product.original_price_inr !== undefined &&
    sellingPrice !== null &&
    product.original_price_inr > sellingPrice;

  return (
    <>
      <PageMeta
        title={`${product.name} — ${settings.business_name}`}
        description={product.description || `${product.name} handcrafted by ${settings.business_name}.`}
      />

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          <nav
            aria-label="Breadcrumb"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              fontSize: '0.84rem',
              color: 'var(--muted)',
              marginBottom: 24,
            }}
          >
            <Link to="/furniture">Furniture</Link>
            <span>/</span>
            {contextRoom && (
              <>
                <Link to={`/rooms/${contextRoom.slug}`}>{contextRoom.name}</Link>
                <span>/</span>
              </>
            )}
            <span style={{ color: 'var(--walnut-900)', fontWeight: 600 }}>{product.name}</span>
          </nav>

          <div className="product-detail-layout">
            {/* Multi-photo Gallery */}
            <div>
              <div
                className="gallery-main"
                onClick={() => setLightboxOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setLightboxOpen(true);
                }}
                aria-label="Open full-size image view"
              >
                <img src={activePhoto} alt={product.name} />
                {product.is_placeholder_image && (
                  <span
                    className="placeholder-note"
                    style={{ position: 'absolute', bottom: 14, left: 14 }}
                  >
                    Sample Product Visual
                  </span>
                )}
              </div>

              {photos.length > 1 && (
                <div className="gallery-thumbs">
                  {photos.map((url, idx) => (
                    <button
                      type="button"
                      key={`${url}-${idx}`}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`gallery-thumb ${activePhotoIdx === idx ? 'is-active' : ''}`}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <img src={url} alt={`${product.name} view ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lookbook Specs & Actions */}
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <span className="badge badge--brass">{product.category}</span>
                {product.subcategory && <span className="badge">{product.subcategory}</span>}
                {product.furniture_type && <span className="badge">{product.furniture_type}</span>}
                {product.tag && <span className="badge badge--dark">{product.tag}</span>}
                {product.is_customizable && (
                  <span className="badge badge--success">Customisable Dimensions</span>
                )}
              </div>

              <h1 style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.1rem)', marginBottom: 10 }}>
                {product.name}
              </h1>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: '1.3rem',
                  fontWeight: 600,
                  color: 'var(--walnut-800)',
                  marginBottom: 18,
                }}
              >
                <span>{formatPricing(product)}</span>
                {hasOriginalMrp && (
                  <span
                    style={{
                      textDecoration: 'line-through',
                      color: 'var(--muted)',
                      fontSize: '1rem',
                      fontWeight: 400,
                    }}
                  >
                    {formatINR(product.original_price_inr)}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="badge badge--success">Save {discountPercent}%</span>
                )}
              </div>

              {product.description && (
                <p style={{ color: 'var(--muted)', fontSize: '1rem', lineHeight: 1.7 }}>
                  {product.description}
                </p>
              )}

              <div className="spec-list">
                {product.sku && (
                  <div className="spec-row">
                    <span className="spec-row__label">Product SKU</span>
                    <span>{product.sku}</span>
                  </div>
                )}
                <div className="spec-row">
                  <span className="spec-row__label">Availability</span>
                  <span>
                    {product.in_stock
                      ? product.stock_quantity > 0
                        ? `Available (${product.stock_quantity} ready · Custom dimensions also available)`
                        : 'Available (Made to order)'
                      : 'Crafted to order on enquiry'}
                  </span>
                </div>
                {product.dimensions && (
                  <div className="spec-row">
                    <span className="spec-row__label">Dimensions</span>
                    <span>{product.dimensions}</span>
                  </div>
                )}
                {product.material && (
                  <div className="spec-row">
                    <span className="spec-row__label">Material</span>
                    <span>{product.material}</span>
                  </div>
                )}
                {product.finish_options.length > 0 && (
                  <div className="spec-row">
                    <span className="spec-row__label">Available Finishes</span>
                    <div className="chip-list">
                      {product.finish_options.map((f) => (
                        <span className="badge" key={f}>
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {product.color_options.length > 0 && (
                  <div className="spec-row">
                    <span className="spec-row__label">Colour Tones</span>
                    <div className="chip-list">
                      {product.color_options.map((c) => (
                        <span className="badge" key={c}>
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="spec-row">
                  <span className="spec-row__label">Customisation</span>
                  <span>
                    {product.is_customizable
                      ? 'Built to custom room dimensions, timber grain, and storage layout.'
                      : 'Standard atelier proportions.'}
                  </span>
                </div>
                {linkedRooms.length > 0 && (
                  <div className="spec-row">
                    <span className="spec-row__label">Suitable Rooms</span>
                    <div className="chip-list">
                      {linkedRooms.map((rm) => (
                        <Link to={`/rooms/${rm.slug}`} className="pill" key={rm.id}>
                          {rm.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {linkedZones.length > 0 && (
                  <div className="spec-row">
                    <span className="spec-row__label">Suitable Corners</span>
                    <div className="chip-list">
                      {linkedZones.map((lz) => (
                        <Link
                          key={lz.zoneId}
                          to={`/room-finder?room=${lz.roomSlug}&zone=${lz.zoneSlug}`}
                          className="pill"
                        >
                          {lz.roomName} · {lz.zoneName}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="detail-actions">
                <Link to={enquireHref} className="btn btn--walnut">
                  Enquire About This Furniture
                </Link>
                <Link to={customDimensionsHref} className="btn btn--outline">
                  Request Custom Dimensions
                </Link>
                <a
                  href={waPricingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--wa"
                >
                  <WhatsAppIcon size={16} /> Ask for Pricing on WhatsApp
                </a>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn btn--outline`}
                    style={{ flex: 1 }}
                    onClick={() => toggleSaved(product)}
                  >
                    <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                    {saved ? 'Saved' : 'Save Item'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={handleShare}
                    aria-label="Share this furniture item"
                  >
                    {copiedLink ? <Check size={15} /> : <Share2 size={15} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <div style={{ marginTop: 72 }}>
              <h2 style={{ fontSize: '2rem', marginBottom: 24 }}>
                More Designs in <em>{product.category}</em>
              </h2>
              <div className="lookbook-grid">
                {relatedProducts.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {lightboxOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            style={{ backgroundColor: 'var(--walnut-950)', padding: 12, maxWidth: 980 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close image preview"
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                backgroundColor: 'rgba(22,16,12,0.85)',
                color: '#fff',
                padding: 8,
                borderRadius: '50%',
              }}
            >
              <X size={20} />
            </button>
            <img
              src={activePhoto}
              alt={product.name}
              style={{ width: '100%', maxHeight: '82vh', objectFit: 'contain' }}
            />
          </div>
        </div>
      )}
    </>
  );
}
