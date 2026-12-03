import React, { useMemo, useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import WhatsAppIcon from '../components/WhatsAppIcon.jsx';
import { useProducts } from '../hooks/useProducts.js';
import { waLink } from '../data/config.js';

export default function Collection() {
  const { products, loading, error, reload } = useProducts();
  const [filter, setFilter] = useState('All');

  const categories = useMemo(
    () => ['All', ...new Set(products.map((p) => p.category))],
    [products]
  );
  const shown = filter === 'All' ? products : products.filter((p) => p.category === filter);

  return (
    <>
      <section className="collection collection--page">
        <SectionHeader
          eyebrow="The Collection"
          title={<>Pieces worth <em>passing down.</em></>}
          sub="A curated selection of our most-loved designs — available in your choice of hardwood and upholstery."
        />

        {error ? (
          <div className="error-box">
            <strong>Could not load products.</strong>
            <p style={{ marginTop: 8, fontSize: '0.85rem' }}>{error.message}</p>
            <button className="btn btn--ghost" onClick={reload} style={{ marginTop: 12 }}>
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="filters">
              {categories.map((c) => (
                <button
                  key={c}
                  className={`filter ${filter === c ? 'filter--active' : ''}`}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="loading-row">Loading collection…</div>
            ) : shown.length === 0 ? (
              <div className="empty-row">
                No pieces in this category yet.
                {/* Debug line — remove once working */}
                <div style={{ fontSize: '0.75rem', marginTop: 6, opacity: 0.6 }}>
                  (DB returned {products.length} products)
                </div>
              </div>
            ) : (
              <div className="grid">
                {shown.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </>
        )}
      </section>

      <section className="bespoke">
        <div className="bespoke__inner">
          <div>
            <div className="eyebrow"><span className="eyebrow__line" />Bespoke</div>
            <h2>Can't find the <em>one?</em></h2>
            <p>We build fully bespoke pieces. Share your space, your reference images, and your imagination — we'll take it from there.</p>
          </div>
          <a
            href={waLink('Hi, I would like to commission a bespoke piece.')}
            target="_blank" rel="noreferrer" className="btn btn--solid btn--lg"
          >
            <WhatsAppIcon size={18} /> Start a bespoke enquiry
          </a>
        </div>
      </section>
    </>
  );
}