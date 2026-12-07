import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProjects, useReviews } from '../hooks/useCatalog';
import { useReveal } from '../hooks/useReveal';
import {
  buildWhatsAppUrl,
  formatDate,
  formatProjectStatusLabel,
} from '../utils/format';
import PageMeta from '../components/PageMeta';
import SectionHeader from '../components/SectionHeader';
import WhatsAppIcon from '../components/WhatsAppIcon';

export default function HomePage() {
  const { settings, sections, rooms } = useSite();
  const { projects, loading: projectsLoading } = useProjects(false);
  const { reviews, loading: reviewsLoading } = useReviews(false);

  useReveal(`${sections.length}-${projects.length}-${reviews.length}`);

  const enabledSections = useMemo(
    () =>
      [...sections]
        .filter((s) => s.is_enabled)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [sections]
  );

  const finderRooms = useMemo(() => rooms.filter((r) => r.show_in_finder), [rooms]);

  const featuredProjects = useMemo(() => {
    const flagged = projects.filter((p) => p.is_featured);
    return (flagged.length > 0 ? flagged : projects).slice(0, 4);
  }, [projects]);

  const flagshipProject = featuredProjects[0] ?? null;
  const secondaryProjects = featuredProjects.slice(1, 4);

  const homepageReviews = useMemo(() => {
    const flagged = reviews.filter((r) => r.show_on_homepage);
    const list = flagged.length > 0 ? flagged : reviews.filter((r) => r.is_featured);
    return (list.length > 0 ? list : reviews).slice(0, 3);
  }, [reviews]);

  const renderSection = (sec: (typeof enabledSections)[number]) => {
    switch (sec.section_key) {
      case 'hero':
        return (
          <div key={sec.id}>
            <section className="hero">
              <div className="hero__media">
                <img
                  src={sec.image_url || '/images/placeholders/hero-interior.jpg'}
                  alt={`${settings.business_name} crafted wood interior`}
                  className="hero__img"
                />
                <div className="hero__scrim" />
              </div>

              <div className="container">
                <div className="hero__content">
                  <div className="eyebrow eyebrow--light">
                    <span className="eyebrow__line" />
                    <span>{sec.eyebrow || `Handcrafted ${settings.heritage_statement}`}</span>
                  </div>
                  <h1 className="hero__title">
                    {sec.headline || 'Crafting Furniture. Creating Legacies.'}
                  </h1>
                  <p className="hero__lead">
                    {sec.subheadline ||
                      'Since 1986, we have believed that great furniture is more than what fills a room. It is what makes a space feel like home.'}
                  </p>

                  <div className="hero__actions">
                    <Link
                      to={sec.primary_cta_href || '/furniture'}
                      className="btn btn--brass btn--lg"
                    >
                      {sec.primary_cta_label || 'Explore Our Furniture'}
                    </Link>
                    <Link
                      to={sec.secondary_cta_href || '/our-story'}
                      className="btn btn--light-outline btn--lg"
                    >
                      {sec.secondary_cta_label || 'Discover Our Story'}
                    </Link>
                  </div>

                  <div className="hero__pillars">
                    <span>Heritage · {settings.heritage_statement}</span>
                    <span>Thoughtful Craftsmanship</span>
                    <span>Tailored to Your Room &amp; Corner</span>
                  </div>
                </div>
              </div>
            </section>

            {settings.promo_banner_enabled && settings.promo_banner_text && (
              <div
                style={{
                  backgroundColor: 'var(--walnut-900)',
                  color: 'var(--bg-ivory)',
                  borderBottom: '1px solid rgba(196, 158, 99, 0.35)',
                  paddingBlock: 14,
                }}
                role="region"
                aria-label="Workshop Announcement"
              >
                <div
                  className="container"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <p style={{ margin: 0, fontSize: '0.94rem', letterSpacing: '0.01em' }}>
                    <span
                      style={{
                        color: 'var(--brass)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        fontSize: '0.72rem',
                        marginRight: 10,
                      }}
                    >
                      Atelier Update
                    </span>
                    {settings.promo_banner_text}
                  </p>
                  {settings.promo_banner_cta_label && (
                    <Link
                      to={settings.promo_banner_cta_href || '/custom-enquiry'}
                      className="btn btn--brass btn--sm"
                    >
                      {settings.promo_banner_cta_label}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'legacy':
        return (
          <section className="section" key={sec.id} data-reveal>
            <div className="container">
              <SectionHeader
                eyebrow={sec.eyebrow || 'Our Legacy'}
                title={
                  sec.headline ||
                  'Four Decades of Craftsmanship. Countless Spaces Made Special.'
                }
                sub={sec.description || settings.about_body || undefined}
                align="left"
              />

              <div className="legacy-grid">
                <div className="legacy-visual">
                  <div className="legacy-visual__frame">
                    <img
                      src={sec.image_url || '/images/placeholders/craft-workshop.jpg'}
                      alt="KJL Furniture woodworking workshop bench"
                      loading="lazy"
                    />
                  </div>
                  <div className="legacy-visual__caption">
                    <span>{settings.heritage_statement} · Made for your space</span>
                    <span className="placeholder-note">Workshop Visual Placeholder</span>
                  </div>
                </div>

                <div>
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
                  <div style={{ marginTop: 28 }}>
                    <Link
                      to={sec.primary_cta_href || '/our-story'}
                      className="btn btn--outline"
                    >
                      {sec.primary_cta_label || 'Read Our Story'} <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'craftsmanship':
        return (
          <section className="section section--linen" key={sec.id} data-reveal>
            <div className="container">
              <SectionHeader
                eyebrow={sec.eyebrow || 'Craftsmanship You Can See'}
                title={sec.headline || 'Quality you can see. Craftsmanship you can trust.'}
                sub={
                  sec.description ||
                  'Timber selection, clean joinery, and careful hand finishing built around the proportions of your room.'
                }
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
        );

      case 'rooms':
        return (
          <section className="section" key={sec.id} data-reveal>
            <div className="container">
              <SectionHeader
                eyebrow={sec.eyebrow || 'Explore by Room'}
                title={sec.headline || 'Find the Right Furniture for Every Room.'}
                sub={sec.description || undefined}
              />

              <div className="rooms-mosaic">
                {rooms.map((room) => (
                  <Link to={`/rooms/${room.slug}`} key={room.id} className="room-tile">
                    <img
                      src={room.hero_image_url || '/images/placeholders/room-living.jpg'}
                      alt={room.name}
                      loading="lazy"
                    />
                    <div className="room-tile__scrim" />
                    <div className="room-tile__body">
                      {room.is_placeholder_image && (
                        <span
                          className="placeholder-note"
                          style={{ marginBottom: 10, fontSize: '0.62rem' }}
                        >
                          Sample Room Visual
                        </span>
                      )}
                      <h3>{room.name}</h3>
                      {room.short_description && <p>{room.short_description}</p>}
                      <span className="room-tile__cta">Explore {room.name} →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );

      case 'room_finder':
        return (
          <section className="section section--linen" key={sec.id} data-reveal>
            <div className="container">
              <div className="featured-project" style={{ marginBottom: 0 }}>
                <div className="featured-project__media">
                  <img
                    src={sec.image_url || '/images/placeholders/room-bedroom.jpg'}
                    alt="Interactive 2D Room and Corner Furniture Finder"
                    loading="lazy"
                  />
                </div>
                <div className="featured-project__body">
                  <div className="eyebrow">
                    <Compass size={15} />
                    <span>{sec.eyebrow || 'Interactive Space Discovery'}</span>
                  </div>
                  <h3>{sec.headline || 'Match Furniture to Your Exact Wall or Corner.'}</h3>
                  <p style={{ color: 'var(--muted)' }}>
                    {sec.description ||
                      'Select your room, click the exact wall or empty corner where you need furniture, and discover proportioned pieces or request custom dimensions.'}
                  </p>

                  <div className="chip-list" style={{ marginBlock: 6 }}>
                    {finderRooms.slice(0, 6).map((room) => (
                      <Link
                        key={room.id}
                        to={`/room-finder?room=${room.slug}`}
                        className="pill"
                      >
                        {room.name}
                      </Link>
                    ))}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
                    <Link
                      to={sec.primary_cta_href || '/room-finder'}
                      className="btn btn--walnut"
                    >
                      {sec.primary_cta_label || 'Open Room & Corner Finder'}
                    </Link>
                    <Link
                      to={sec.secondary_cta_href || '/custom-enquiry'}
                      className="btn btn--outline"
                    >
                      {sec.secondary_cta_label || 'Request Custom Dimensions'}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'projects':
        if (settings.show_portfolio_public === false) return null;
        return (
          <section className="section" key={sec.id} data-reveal>
            <div className="container">
              <SectionHeader
                eyebrow={sec.eyebrow || 'Our Best Projects'}
                title={sec.headline || "Spaces We've Had the Privilege to Create."}
                sub={sec.description || undefined}
              />

              {projectsLoading ? (
                <div className="state-panel">
                  <p>Loading completed projects…</p>
                </div>
              ) : flagshipProject ? (
                <>
                  <article className="featured-project">
                    <div className="featured-project__media">
                      <img
                        src={flagshipProject.cover_image_url}
                        alt={flagshipProject.title}
                        loading="lazy"
                      />
                    </div>
                    <div className="featured-project__body">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <span className="badge badge--brass">{flagshipProject.room_category}</span>
                        <span className="badge badge--dark">
                          {formatProjectStatusLabel(flagshipProject.project_status)}
                        </span>
                        {flagshipProject.before_image_url && flagshipProject.after_image_url && (
                          <span className="badge">
                            <Layers size={13} /> Before &amp; After
                          </span>
                        )}
                      </div>
                      <h3>{flagshipProject.title}</h3>
                      {flagshipProject.short_description && (
                        <p style={{ color: 'var(--muted)' }}>
                          {flagshipProject.short_description}
                        </p>
                      )}
                      {flagshipProject.furniture_used.length > 0 && (
                        <div className="chip-list">
                          {flagshipProject.furniture_used.map((item) => (
                            <span className="badge" key={item}>
                              {item}
                            </span>
                          ))}
                        </div>
                      )}
                      <div style={{ marginTop: 8 }}>
                        <Link
                          to={`/projects/${flagshipProject.slug}`}
                          className="btn btn--walnut"
                        >
                          View Project Details →
                        </Link>
                      </div>
                    </div>
                  </article>

                  {secondaryProjects.length > 0 && (
                    <div className="projects-grid">
                      {secondaryProjects.map((project) => (
                        <Link
                          to={`/projects/${project.slug}`}
                          key={project.id}
                          className="project-card"
                        >
                          <div className="project-card__img">
                            <img
                              src={project.cover_image_url}
                              alt={project.title}
                              loading="lazy"
                            />
                            <div className="project-card__badges">
                              <span className="badge badge--dark">{project.room_category}</span>
                              <span className="badge badge--brass">
                                {formatProjectStatusLabel(project.project_status)}
                              </span>
                            </div>
                          </div>
                          <div className="project-card__body">
                            <h3>{project.title}</h3>
                            {project.short_description && (
                              <p className="project-card__desc">{project.short_description}</p>
                            )}
                            <div className="project-card__meta">
                              <span>{project.location || project.client_label || 'Completed'}</span>
                              <span>
                                {project.completed_on ? formatDate(project.completed_on) : 'View →'}
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  <div style={{ textAlign: 'center', marginTop: 32 }}>
                    <Link to="/projects" className="btn btn--outline">
                      View All Projects
                    </Link>
                  </div>
                </>
              ) : (
                <div className="state-panel">
                  <h3>Real Completed Projects Added by Our Team</h3>
                  <p>
                    We only publish authentic photographs of finished residential and custom
                    installations—never sample imagery presented as completed work. Explore our
                    furniture by room or share your space for a custom quote.
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <Link to="/room-finder" className="btn btn--walnut">
                      Explore Room &amp; Corner Finder
                    </Link>
                    <Link to="/custom-enquiry" className="btn btn--outline">
                      Request a Custom Design
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'reviews':
        return (
          <section className="section section--linen" key={sec.id} data-reveal>
            <div className="container">
              <SectionHeader
                eyebrow={sec.eyebrow || 'Customer Experiences'}
                title={sec.headline || 'Built on Trust. Remembered for Generations.'}
                sub={sec.description || undefined}
              />

              {reviewsLoading ? (
                <div className="state-panel">
                  <p>Loading customer experiences…</p>
                </div>
              ) : homepageReviews.length > 0 ? (
                <>
                  <div className="reviews-grid">
                    {homepageReviews.map((rev) => (
                      <article className="review-card" key={rev.id}>
                        {rev.photo_url && (
                          <div className="review-card__photo">
                            <img
                              src={rev.photo_url}
                              alt={`Furniture for ${rev.customer_name}`}
                              loading="lazy"
                            />
                          </div>
                        )}
                        <p className="review-card__quote">“{rev.review_text}”</p>
                        <div className="review-card__foot">
                          <div>
                            <div className="review-card__author">
                              {rev.has_name_consent ? rev.customer_name : 'Verified Homeowner'}
                            </div>
                            <div className="review-card__meta">
                              {[rev.project_or_category, rev.location].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          {rev.review_date && (
                            <span className="review-card__meta">
                              {formatDate(rev.review_date)}
                            </span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                  <div style={{ textAlign: 'center', marginTop: 32 }}>
                    <Link to="/reviews" className="btn btn--outline">
                      Read All Customer Reviews
                    </Link>
                  </div>
                </>
              ) : (
                <div className="state-panel">
                  <h3>Verified Customer Experiences</h3>
                  <p>
                    Only genuine reviews submitted by homeowners with consent are published here.
                    Share your own experience or explore our catalogue while new customer stories are
                    reviewed.
                  </p>
                  <Link to="/reviews" className="btn btn--outline">
                    Share Your Experience
                  </Link>
                </div>
              )}
            </div>
          </section>
        );

      case 'final_enquiry':
        return (
          <section className="final-band" key={sec.id} data-reveal>
            <div className="container">
              <div className="final-band__inner">
                <div className="eyebrow eyebrow--center eyebrow--light">
                  <span className="eyebrow__line" />
                  <span>{sec.eyebrow || 'Start a Conversation'}</span>
                  <span className="eyebrow__line" />
                </div>
                <h2>{sec.headline || "Let's Create Something Beautiful for Your Space."}</h2>
                <p>
                  {sec.description ||
                    'Share your room, your wall dimensions, or a corner that needs thoughtful storage.'}
                </p>
                <div className="final-band__actions">
                  <Link to="/contact" className="btn btn--brass btn--lg">
                    Discuss Your Furniture
                  </Link>
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsapp_number,
                      `Hello ${settings.business_name}, I would like to discuss furniture for my home.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--wa btn--lg"
                  >
                    <WhatsAppIcon size={18} /> WhatsApp Us
                  </a>
                  <Link to="/custom-enquiry" className="btn btn--light-outline btn--lg">
                    Request a Custom Design
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <PageMeta
        title={`${settings.business_name} — Handcrafted ${settings.heritage_statement} | ${settings.tagline}`}
        description={
          settings.about_body ||
          'KJL Furniture — Bespoke and solid-wood furniture handcrafted since 1986.'
        }
      />
      {enabledSections.map((sec) => renderSection(sec))}
    </>
  );
}
