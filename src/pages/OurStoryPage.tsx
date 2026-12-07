import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../utils/format';
import PageMeta from '../components/PageMeta';
import SectionHeader from '../components/SectionHeader';
import WhatsAppIcon from '../components/WhatsAppIcon';

export default function OurStoryPage() {
  const { settings } = useSite();

  return (
    <>
      <PageMeta
        title={`Our Story — ${settings.business_name} (${settings.heritage_statement})`}
        description={settings.about_body || undefined}
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Heritage · {settings.heritage_statement}</span>
          </div>
          <h1>{settings.about_heading || 'Four Decades of Craftsmanship.'}</h1>
          <p>{settings.about_body}</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="legacy-grid">
            <div className="legacy-visual">
              <div className="legacy-visual__frame">
                <img
                  src="/images/placeholders/craft-workshop.jpg"
                  alt="KJL Furniture carpentry workbench"
                />
              </div>
              <div className="legacy-visual__caption">
                <span>Founded {settings.founded_year}</span>
                <span className="placeholder-note">Workshop Visual Placeholder</span>
              </div>
            </div>

            <div>
              <SectionHeader
                eyebrow="Philosophy"
                title="Heritage — Craftsmanship — Customisation."
                align="left"
              />
              <p style={{ color: 'var(--muted)', marginBottom: 24 }}>
                {settings.business_history ||
                  'Every home holds its own proportions, light, and daily routines. Since 1986, our focus has been creating calm, thoughtfully constructed furniture shaped around the spaces people live in.'}
              </p>

              <div className="timeline-list">
                {settings.legacy_milestones.map((m) => (
                  <div className="timeline-row" key={m.id}>
                    <span className="timeline-row__phase">{m.phase}</span>
                    <div className="timeline-row__body">
                      <h3>{m.title}</h3>
                      <p>{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--linen">
        <div className="container">
          <SectionHeader
            eyebrow="Workmanship"
            title="Craftsmanship You Can See."
            sub="Honest material selection, crisp structural joints, and attentive finishing."
          />

          <div className="craft-grid">
            {settings.craftsmanship_pillars.map((pillar) => (
              <article className="craft-card" key={pillar.id}>
                <div className="craft-card__img">
                  <img src={pillar.image_url} alt={pillar.title} loading="lazy" />
                </div>
                <div className="craft-card__body">
                  <div className="craft-card__sub">{pillar.subtitle}</div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="final-band">
        <div className="container">
          <div className="final-band__inner">
            <h2>Visit Our Workshop or Discuss Your Space.</h2>
            <p>
              {settings.address} · {settings.opening_hours}
            </p>
            <div className="final-band__actions">
              <Link to="/room-finder" className="btn btn--brass btn--lg">
                Try Room &amp; Corner Finder
              </Link>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp_number,
                  `Hello ${settings.business_name}, I would love to discuss furniture for my home.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn--wa btn--lg"
              >
                <WhatsAppIcon size={18} /> WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
