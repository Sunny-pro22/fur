import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../utils/format';
import WhatsAppIcon from './WhatsAppIcon';

export default function Footer() {
  const { settings, rooms } = useSite();
  const socialEntries = Object.entries(settings.social_links || {}).filter(
    ([, url]) => typeof url === 'string' && url.trim().length > 0
  );

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <h3>{settings.business_name}</h3>
            <p style={{ color: 'var(--brass-soft)', fontSize: '0.82rem', marginBottom: 10 }}>
              {settings.heritage_statement} · {settings.tagline}
            </p>
            <p>{settings.footer_content}</p>
            <div style={{ marginTop: 18 }}>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp_number,
                  `Hello ${settings.business_name}, I would like to discuss furniture for my home.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn--wa btn--sm"
              >
                <WhatsAppIcon size={15} /> WhatsApp Us
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Explore</h4>
            <div className="footer-col__links">
              <Link to="/">Home</Link>
              <Link to="/our-story">Our Story</Link>
              <Link to="/furniture">Furniture Catalogue</Link>
              <Link to="/room-finder">Room &amp; Corner Finder</Link>
              <Link to="/projects">Our Projects</Link>
              <Link to="/reviews">Customer Reviews</Link>
              <Link to="/custom-enquiry">Custom Furniture</Link>
              <Link to="/contact">Contact Us</Link>
            </div>
          </div>

          <div className="footer-col">
            <h4>Rooms</h4>
            <div className="footer-col__links">
              {rooms.slice(0, 8).map((r) => (
                <Link key={r.id} to={`/rooms/${r.slug}`}>
                  {r.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="footer-col">
            <h4>Workshop &amp; Contact</h4>
            <div className="footer-col__links">
              {settings.address && <span>{settings.address}</span>}
              {settings.phone && (
                <a href={`tel:${settings.phone.replace(/\s+/g, '')}`}>{settings.phone}</a>
              )}
              {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
              {settings.secondary_email && (
                <a href={`mailto:${settings.secondary_email}`}>{settings.secondary_email}</a>
              )}
              {settings.opening_hours && (
                <span style={{ color: 'rgba(247,243,236,0.6)', fontSize: '0.82rem' }}>
                  {settings.opening_hours}
                </span>
              )}
              {socialEntries.length > 0 && (
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
                  {socialEntries.map(([network, url]) => (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ textTransform: 'capitalize', color: 'var(--brass-soft)' }}
                    >
                      {network}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="footer-base">
          <span>
            © {new Date().getFullYear()} {settings.business_name}. {settings.heritage_statement}.
          </span>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Link to="/custom-enquiry">Commission Custom Piece</Link>
            <Link to="/admin">Owner Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
