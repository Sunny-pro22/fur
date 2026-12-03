import React, { useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import WhatsAppIcon from '../components/WhatsAppIcon.jsx';
import { useWorks } from '../hooks/useWorks.js';
import { waLink } from '../data/config.js';
import { formatDate } from '../utils/format.js';

export default function Works() {
  const { works, loading, error } = useWorks();
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  const categories = ['All', ...new Set(works.map((w) => w.category))];
  const shown = filter === 'All' ? works : works.filter((w) => w.category === filter);

  return (
    <>
      <section className="works-page">
        <SectionHeader eyebrow="Past Works" title={<>Commissions we have <em>delivered.</em></>} sub="A record of spaces we have had the privilege to furnish - private, hospitality, and commercial." />
        {error && <div className="error-box">Could not load works.</div>}
        {!error && (
          <>
            <div className="filters">
              {categories.map((c) => (
                <button key={c} className={'filter ' + (filter === c ? 'filter--active' : '')} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            {loading ? (
              <div className="loading-row">Loading works...</div>
            ) : shown.length === 0 ? (
              <div className="empty-row">No works in this category yet.</div>
            ) : (
              <div className="works-grid">
                {shown.map((w) => (
                  <button key={w.id} className="work-card work-card--btn" onClick={() => setOpen(w)} type="button">
                    <div className="work-card__img"><img src={w.cover_image_url} alt={w.title} loading="lazy" /></div>
                    <div className="work-card__body">
                      <span className="work-card__cat">{w.category}</span>
                      <h3>{w.title}</h3>
                      {w.client && <p className="work-card__client">{w.client}</p>}
                      {w.completed_on && <p className="work-card__date">Completed {formatDate(w.completed_on)}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div className="bespoke" style={{ marginTop: 60 }}>
          <div className="bespoke__inner">
            <div>
              <div className="eyebrow"><span className="eyebrow__line" />Bespoke</div>
              <h2>Want to be the <em>next?</em></h2>
              <p>Every commission starts with a conversation. Tell us about your space.</p>
            </div>
            <a href={waLink('Hi, I would like to commission a bespoke project.')} target="_blank" rel="noreferrer" className="btn btn--solid btn--lg">
              <WhatsAppIcon size={18} /> Start a conversation
            </a>
          </div>
        </div>
      </section>
      {open && (
        <div className="work-modal" onClick={() => setOpen(null)}>
          <div className="work-modal__inner" onClick={(e) => e.stopPropagation()}>
            <button className="work-modal__close" onClick={() => setOpen(null)} aria-label="Close">x</button>
            <img src={open.cover_image_url} alt={open.title} className="work-modal__cover" />
            <div className="work-modal__body">
              <span className="work-card__cat">{open.category}</span>
              <h2>{open.title}</h2>
              {open.client && <p className="work-modal__client">{open.client}</p>}
              {open.description && <p className="work-modal__desc">{open.description}</p>}
              {open.completed_on && <p className="work-modal__meta">Completed {formatDate(open.completed_on)}</p>}
              {open.gallery_urls && open.gallery_urls.length > 0 && (
                <div className="work-modal__gallery">
                  {open.gallery_urls.map((u, i) => <img key={i} src={u} alt={open.title + ' ' + (i + 1)} loading="lazy" />)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
