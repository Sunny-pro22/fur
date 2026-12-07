import { Link } from 'react-router-dom';
import { X, Trash2 } from 'lucide-react';
import { useShortlist } from '../context/ShortlistContext';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl, formatPricing } from '../utils/format';
import WhatsAppIcon from './WhatsAppIcon';

export default function SavedDrawer() {
  const { items, drawerOpen, setDrawerOpen, toggleSaved, clearSaved } = useShortlist();
  const { settings } = useSite();

  if (!drawerOpen) return null;

  const waMessage =
    items.length > 0
      ? `Hello ${settings.business_name},\n\nI saved these furniture pieces and would like to discuss pricing and sizing:\n${items
          .map((item, idx) => `${idx + 1}. ${item.name} (${formatPricing(item)})`)
          .join('\n')}`
      : `Hello ${settings.business_name}, I would like to discuss custom furniture.`;

  return (
    <div
      className="shortlist-backdrop"
      onClick={() => setDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Saved furniture items"
    >
      <div
        className="shortlist-drawer"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shortlist-drawer__head">
          <div>
            <h3 style={{ fontSize: '1.6rem' }}>Saved Pieces</h3>
            <p className="field__hint">
              {items.length} {items.length === 1 ? 'item' : 'items'} shortlisted for your space
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close saved drawer"
          >
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div style={{ padding: '48px 12px', textAlign: 'center' }}>
            <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
              Save any furniture piece while browsing to compare finishes or ask about pricing
              together.
            </p>
            <Link
              to="/furniture"
              className="btn btn--walnut btn--sm"
              onClick={() => setDrawerOpen(false)}
            >
              Browse Furniture
            </Link>
          </div>
        ) : (
          <>
            <div className="shortlist-drawer__list">
              {items.map((item) => (
                <div className="shortlist-item" key={item.id}>
                  <img src={item.image_url} alt={item.name} />
                  <div>
                    <Link
                      to={`/furniture/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      style={{ fontWeight: 600, display: 'block' }}
                    >
                      {item.name}
                    </Link>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                      {formatPricing(item)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => toggleSaved(item)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gap: 10, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
              <a
                href={buildWhatsAppUrl(settings.whatsapp_number, waMessage)}
                target="_blank"
                rel="noreferrer"
                className="btn btn--wa"
              >
                <WhatsAppIcon size={16} /> Discuss Saved Pieces on WhatsApp
              </a>
              <Link
                to={`/custom-enquiry?productName=${encodeURIComponent(
                  items.map((i) => i.name).join(', ')
                )}`}
                className="btn btn--walnut"
                onClick={() => setDrawerOpen(false)}
              >
                Request Custom Enquiry
              </Link>
              <button type="button" className="btn btn--ghost btn--sm" onClick={clearSaved}>
                Clear Shortlist
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
