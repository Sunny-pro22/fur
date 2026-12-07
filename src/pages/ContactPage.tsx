import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProducts } from '../hooks/useCatalog';
import { buildWhatsAppUrl } from '../utils/format';
import { getVisibleSocialLinks } from '../utils/social';
import PageMeta from '../components/PageMeta';
import EnquiryForm from '../components/EnquiryForm';
import SocialLinksBar from '../components/SocialLinksBar';
import WhatsAppIcon from '../components/WhatsAppIcon';

export default function ContactPage() {
  const { settings, socialLinks } = useSite();
  const { products } = useProducts(false);
  const visibleSocial = getVisibleSocialLinks(socialLinks);

  return (
    <>
      <PageMeta
        title={`Contact Us — ${settings.business_name}`}
        description={`Visit or reach ${settings.business_name}. ${settings.address ?? ''}`}
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Get in Touch</span>
          </div>
          <h1>
            Let's Discuss <em>Your Space</em>
          </h1>
          <p>
            Whether you are furnishing a single empty corner or planning multiple rooms, reach out
            by phone, WhatsApp, or the form below.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="split-layout">
            <div className="info-stack">
              <div className="info-box">
                <h3>Direct Consultation</h3>
                <div style={{ display: 'grid', gap: 12, marginTop: 12, color: 'var(--muted)' }}>
                  {settings.address && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <MapPin size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{settings.address}</span>
                    </div>
                  )}
                  {settings.phone && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <Phone size={18} style={{ flexShrink: 0 }} />
                      <a href={`tel:${settings.phone.replace(/\s+/g, '')}`}>{settings.phone}</a>
                    </div>
                  )}
                  {settings.email && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <Mail size={18} style={{ flexShrink: 0 }} />
                      <div>
                        <a href={`mailto:${settings.email}`} style={{ display: 'block' }}>
                          {settings.email}
                        </a>
                        {settings.secondary_email && (
                          <a href={`mailto:${settings.secondary_email}`} style={{ display: 'block' }}>
                            {settings.secondary_email}
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                  {settings.opening_hours && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{settings.opening_hours}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsapp_number,
                      `Hello ${settings.business_name}, I would like to speak with your team about furniture.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--wa"
                  >
                    <WhatsAppIcon size={16} /> WhatsApp Us
                  </a>
                  <Link to="/room-finder" className="btn btn--outline">
                    Room &amp; Corner Finder
                  </Link>
                </div>
              </div>

              {visibleSocial.length > 0 && (
                <div className="info-box">
                  <h3>Follow &amp; Connect</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: 14 }}>
                    Explore recent furniture craftsmanship, workshop highlights, and home
                    installations across our official channels.
                  </p>
                  <SocialLinksBar
                    links={socialLinks}
                    variant="contact"
                    showHandles
                    ariaLabel="Contact social media profiles"
                  />
                </div>
              )}

              <div className="info-box">
                <h3>{settings.business_name}</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
                  {settings.heritage_statement} · {settings.tagline}
                </p>
              </div>
            </div>

            <EnquiryForm mode="contact" products={products} />
          </div>
        </div>
      </section>
    </>
  );
}
