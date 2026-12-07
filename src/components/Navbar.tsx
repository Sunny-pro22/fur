import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, ChevronDown, Menu, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useShortlist } from '../context/ShortlistContext';
import { buildWhatsAppUrl } from '../utils/format';
import SocialLinksBar from './SocialLinksBar';
import WhatsAppIcon from './WhatsAppIcon';

export default function Navbar() {
  const { settings, rooms, socialLinks } = useSite();
  const { items, setDrawerOpen } = useShortlist();
  const { pathname } = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roomsMenuOpen, setRoomsMenuOpen] = useState(false);

  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setRoomsMenuOpen(false);
  }, [pathname]);

  const headerClass = [
    'site-header',
    isHome ? 'site-header--hero' : '',
    scrolled || !isHome ? 'site-header--solid' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <header className={headerClass}>
        <div className="container site-header__inner">
          <Link to="/" className="site-brand">
            <img
              src={settings.logo_url || '/flogo.png'}
              alt={`${settings.business_name} logo`}
              className="site-brand__logo"
            />
            <span className="site-brand__text">
              <span className="site-brand__name">{settings.business_name}</span>
              <span className="site-brand__heritage">{settings.heritage_statement}</span>
            </span>
          </Link>

          <nav className="site-nav" aria-label="Main navigation">
            <NavLink to="/" end className="site-nav__link">
              Home
            </NavLink>
            {settings.show_catalogue_public !== false && (
              <NavLink to="/furniture" className="site-nav__link">
                Furniture
              </NavLink>
            )}
            <NavLink to="/room-finder" className="site-nav__link">
              Room &amp; Corner Finder
            </NavLink>

            <div
              className="site-nav__dropdown"
              onMouseEnter={() => setRoomsMenuOpen(true)}
              onMouseLeave={() => setRoomsMenuOpen(false)}
            >
              <button
                type="button"
                className="site-nav__link"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => setRoomsMenuOpen((v) => !v)}
                aria-expanded={roomsMenuOpen}
              >
                Rooms <ChevronDown size={14} />
              </button>
              {roomsMenuOpen && (
                <div className="site-nav__dropdown-menu" role="menu">
                  {rooms.map((room) => (
                    <Link
                      key={room.id}
                      to={`/rooms/${room.slug}`}
                      className="site-nav__dropdown-item"
                      role="menuitem"
                      onClick={() => setRoomsMenuOpen(false)}
                    >
                      <span>{room.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>→</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {settings.show_portfolio_public !== false && (
              <NavLink to="/projects" className="site-nav__link">
                Projects
              </NavLink>
            )}
            <NavLink to="/our-story" className="site-nav__link">
              Our Story
            </NavLink>
            <NavLink to="/reviews" className="site-nav__link">
              Reviews
            </NavLink>
            <NavLink to="/contact" className="site-nav__link">
              Contact
            </NavLink>
          </nav>

          <div className="site-header__actions">
            <SocialLinksBar
              links={socialLinks}
              variant="header"
              ariaLabel="Header social media links"
            />

            <button
              type="button"
              className="saved-trigger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open saved furniture shortlist"
            >
              <Bookmark size={14} />
              <span className="saved-trigger__label">Saved</span>
              {items.length > 0 && <span className="saved-trigger__count">{items.length}</span>}
            </button>

            <a
              href={buildWhatsAppUrl(
                settings.whatsapp_number,
                `Hello ${settings.business_name}, I would like to enquire about furniture for my home.`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn btn--wa btn--sm site-header__wa-btn"
              aria-label="WhatsApp KJL Furniture"
            >
              <WhatsAppIcon size={15} />
              <span className="site-header__wa-label">WhatsApp</span>
            </a>

            <button
              type="button"
              className="burger-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-drawer" data-lenis-prevent role="dialog" aria-modal="true">
          <div className="mobile-drawer__head">
            <Link to="/" className="site-brand" onClick={() => setMobileOpen(false)}>
              <img
                src={settings.logo_url || '/flogo.png'}
                alt={settings.business_name}
                className="site-brand__logo"
              />
              <span className="site-brand__text">
                <span className="site-brand__name">{settings.business_name}</span>
                <span className="site-brand__heritage">{settings.heritage_statement}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              style={{ color: 'var(--bg-ivory)', padding: 8 }}
            >
              <X size={24} />
            </button>
          </div>

          <div className="mobile-drawer__links">
            <Link to="/" className="mobile-drawer__link">
              Home
            </Link>
            <Link to="/room-finder" className="mobile-drawer__link">
              Room &amp; Corner Finder
            </Link>
            {settings.show_catalogue_public !== false && (
              <Link to="/furniture" className="mobile-drawer__link">
                Furniture Catalogue
              </Link>
            )}
            {settings.show_portfolio_public !== false && (
              <Link to="/projects" className="mobile-drawer__link">
                Projects Portfolio
              </Link>
            )}
            <Link to="/our-story" className="mobile-drawer__link">
              Our Story
            </Link>
            <Link to="/reviews" className="mobile-drawer__link">
              Customer Reviews
            </Link>
            <Link to="/custom-enquiry" className="mobile-drawer__link">
              Custom Furniture Enquiry
            </Link>
            <Link to="/contact" className="mobile-drawer__link">
              Contact Us
            </Link>
          </div>

          <div>
            <p
              style={{
                fontSize: '0.72rem',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--brass-soft)',
              }}
            >
              Explore by Room
            </p>
            <div className="mobile-drawer__rooms">
              {rooms.map((r) => (
                <Link key={r.id} to={`/rooms/${r.slug}`} className="mobile-drawer__room-chip">
                  {r.name}
                </Link>
              ))}
            </div>
          </div>

          <SocialLinksBar
            links={socialLinks}
            variant="drawer"
            ariaLabel="Mobile social media links"
          />

          <a
            href={buildWhatsAppUrl(
              settings.whatsapp_number,
              `Hello ${settings.business_name}, I would like to discuss furniture for my space.`
            )}
            target="_blank"
            rel="noreferrer"
            className="btn btn--wa btn--lg"
          >
            <WhatsAppIcon size={18} /> Chat on WhatsApp
          </a>
        </div>
      )}
    </>
  );
}
