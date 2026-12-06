import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import HeroShowcase from '../components/HeroShowcase.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import WhatsAppIcon from '../components/WhatsAppIcon.jsx';
import { useProducts } from '../hooks/useProducts.js';
import { useWorks } from '../hooks/useWorks.js';
import { useReveal } from '../hooks/useReveal.js';
import { TESTIMONIALS } from '../data/testimonials.js';
import { JOURNAL } from '../data/journal.js';
import { waLink } from '../data/config.js';

const CATEGORIES = [
  { name: 'Living',   count: '48 pieces', image: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=900&q=80' },
  { name: 'Dining',   count: '32 pieces', image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=900&q=80' },
  { name: 'Bedroom',  count: '26 pieces', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80' },
  { name: 'Lighting', count: '18 pieces', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80' },
];

const PROCESS = [
  { step: '01', title: 'Consultation', text: 'A private conversation to understand your space, your taste, and your story.' },
  { step: '02', title: 'Design',       text: 'Hand-drawn plans and material boards, refined with you until every line feels right.' },
  { step: '03', title: 'Craft',        text: 'Built by a single master craftsman over 8–14 weeks. Every joint signed by its maker.' },
  { step: '04', title: 'Delivery',     text: 'White-glove, fully insured delivery to any address in India.' },
];

export default function Home() {
  const { products, loading } = useProducts();
  const { works } = useWorks();
  const featured = products.slice(0, 8);
  const featuredWorks = works.filter((w) => w.featured).slice(0, 3);

  /* Scroll-reveal for every [data-reveal] element */
  useReveal();

  /* Hero copy entrance (independent of HeroShowcase) */
  const heroCopyRef = useRef(null);
  useEffect(() => {
    if (!heroCopyRef.current) return;
    const tl = gsap.timeline({ delay: 0.35 });
    const els = heroCopyRef.current.querySelectorAll('[data-hero]');
    tl.fromTo(
      els,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.12, ease: 'power3.out' }
    );
    return () => tl.kill();
  }, []);

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="hero">
        <div className="hero__glow" />
        <div className="hero__inner">
          <div className="hero__copy" ref={heroCopyRef}>
            <div className="eyebrow" data-hero>
              <span className="eyebrow__line" />
              Handcrafted since 1986
            </div>
            <h1 className="hero__title" data-hero>
              Furniture that
              <br />
              outlives <em>trends.</em>
            </h1>
            <p className="hero__sub" data-hero>
              Four decades of obsessive craftsmanship. Every curve, joint and stitch
              is finished by hand in our atelier — then delivered to your door,
              anywhere in the world.
            </p>

            <div className="hero__cta" data-hero>
              <Link to="/collection" className="btn btn--solid">Explore the Collection</Link>
              <a
                href={waLink('Hi! I would like a private consultation with KJL Furnitures.')}
                target="_blank" rel="noreferrer" className="btn btn--ghost"
              >
                Book a Consultation
              </a>
            </div>

            <div className="hero__stats" data-hero>
              <div><strong>40</strong><span>Years of craft</span></div>
              <div className="hero__stats-div" />
              <div><strong>68</strong><span>Cities served</span></div>
              <div className="hero__stats-div" />
              <div><strong>100%</strong><span>Hand finished</span></div>
            </div>
          </div>

          <div className="hero__stage">
            <HeroShowcase products={products} />
          </div>
        </div>

        <div className="hero__marquee">
          <div className="marquee-track">
            {[...Array(2)].map((_, k) => (
              <span key={k} className="marquee-group">
                <i>◆</i> Made in India <i>◆</i> Solid Walnut &amp; Oak <i>◆</i> Lifetime Warranty
                <i>◆</i> Free Pan-India Shipping <i>◆</i> Bespoke Sizing <i>◆</i> Master Craftsmen
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PRESS ============ */}
      <section className="press">
        <div className="press__inner" data-reveal>
          <span className="press__label">As featured in</span>
          <div className="press__logos">
            <span>ARCHITECTURAL DIGEST</span>
            <span>ELLE DECOR</span>
            <span>WALLPAPER*</span>
            <span>KINFOLK</span>
            <span>MONOCLE</span>
          </div>
        </div>
      </section>

      {/* ============ CATEGORIES ============ */}
      <section className="categories">
        <div data-reveal>
          <SectionHeader
            eyebrow="Shop by room"
            title={<>Rooms <em>we love.</em></>}
            sub="Four collections, one philosophy — pieces built to be inherited."
          />
        </div>
        <div className="categories__grid">
          {CATEGORIES.map((c, i) => (
            <Link
              to="/collection"
              key={c.name}
              className="category-tile"
              data-reveal
              data-reveal-delay={i * 0.08}
            >
              <img src={c.image} alt={c.name} loading="lazy" />
              <div className="category-tile__overlay">
                <span className="category-tile__count">{c.count}</span>
                <h3>{c.name}</h3>
                <span className="category-tile__cta">Discover →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ FEATURED PRODUCTS ============ */}
      <section className="collection">
        <div data-reveal>
          <SectionHeader
            eyebrow="The Collection"
            title={<>Pieces worth <em>passing down.</em></>}
            sub="A curated selection of our most-loved designs — available in your choice of hardwood and upholstery."
          />
        </div>
        {loading ? (
          <div className="loading-row">Loading collection…</div>
        ) : (
          <div className="grid">
            {featured.map((p, i) => (
              <div key={p.id} data-reveal data-reveal-delay={i * 0.05}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
        <div className="collection__more" data-reveal>
          <Link to="/collection" className="btn btn--solid">View Full Collection</Link>
        </div>
      </section>

      {/* ============ FEATURED WORKS ============ */}
      {featuredWorks.length > 0 && (
        <section className="works-section">
          <div data-reveal>
            <SectionHeader
              eyebrow="Past Works"
              title={<>Recent <em>commissions.</em></>}
              sub="A glimpse at the spaces we've had the privilege to furnish."
            />
          </div>
          <div className="works-grid">
            {featuredWorks.map((w, i) => (
              <Link
                to="/works"
                key={w.id}
                className="work-card"
                data-reveal
                data-reveal-delay={i * 0.08}
              >
                <div className="work-card__img">
                  <img src={w.cover_image_url} alt={w.title} loading="lazy" />
                </div>
                <div className="work-card__body">
                  <span className="work-card__cat">{w.category}</span>
                  <h3>{w.title}</h3>
                  {w.client && <p className="work-card__client">{w.client}</p>}
                </div>
              </Link>
            ))}
          </div>
          <div className="collection__more" data-reveal>
            <Link to="/works" className="btn btn--ghost">View All Works</Link>
          </div>
        </section>
      )}

      {/* ============ PROCESS ============ */}
      <section className="process">
        <div className="process__inner">
          <div className="process__left" data-reveal>
            <SectionHeader
              align="left"
              eyebrow="The Atelier"
              title={<>From sketch to <em>signature.</em></>}
              sub="Every piece passes through four careful stages. Nothing is rushed; nothing is outsourced."
            />
            <a
              href={waLink('I would like to commission a bespoke piece.')}
              target="_blank" rel="noreferrer" className="btn btn--ghost"
            >
              Commission a Piece
            </a>
          </div>
          <div className="process__right">
            {PROCESS.map((p, i) => (
              <div
                className="process-step"
                key={p.step}
                data-reveal
                data-reveal-delay={i * 0.06}
              >
                <span className="process-step__num">{p.step}</span>
                <div>
                  <h4>{p.title}</h4>
                  <p>{p.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ STATS ============ */}
      <section className="stats-band">
        <div className="stats-band__inner">
          <div data-reveal><strong>40</strong><span>Years of craft</span></div>
          <div data-reveal data-reveal-delay="0.06"><strong>12,000+</strong><span>Pieces delivered</span></div>
          <div data-reveal data-reveal-delay="0.12"><strong>68</strong><span>Cities served</span></div>
          <div data-reveal data-reveal-delay="0.18"><strong>120</strong><span>Master artisans</span></div>
        </div>
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="testimonials">
        <div data-reveal>
          <SectionHeader eyebrow="Voices" title={<>What our clients <em>say.</em></>} />
        </div>
        <div className="testimonials__grid">
          {TESTIMONIALS.map((t, i) => (
            <div
              className="testimonial"
              key={i}
              data-reveal
              data-reveal-delay={i * 0.08}
            >
              <div className="testimonial__quote">“</div>
              <p>{t.quote}</p>
              <div className="testimonial__by">
                <strong>{t.name}</strong>
                <span>{t.role}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ JOURNAL ============ */}
      <section className="journal">
        <div data-reveal>
          <SectionHeader eyebrow="The Journal" title={<>Stories from the <em>atelier.</em></>} />
        </div>
        <div className="journal__grid">
          {JOURNAL.map((j, i) => (
            <article
              className="journal-card"
              key={i}
              data-reveal
              data-reveal-delay={i * 0.08}
            >
              <div className="journal-card__img">
                <img src={j.image} alt={j.title} loading="lazy" />
                <span className="journal-card__cat">{j.category}</span>
              </div>
              <div className="journal-card__body">
                <div className="journal-card__meta">
                  <span>{j.date}</span><span>·</span><span>{j.read}</span>
                </div>
                <h3>{j.title}</h3>
                <span className="journal-card__cta">Read article →</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ============ NEWSLETTER ============ */}
      <section className="newsletter">
        <div className="newsletter__inner" data-reveal>
          <div className="newsletter__copy">
            <div className="eyebrow">
              <span className="eyebrow__line" />
              The Letter
            </div>
            <h2>Slow news from the atelier.</h2>
            <p>New collections, workshop stories, and a private preview invitation — once a month, never more.</p>
          </div>
          <form
            className="newsletter__form"
            onSubmit={(e) => {
              e.preventDefault();
              const email = e.target.email.value;
              window.open(waLink(`Hi, I'd like to subscribe to The Letter. My email: ${email}`), '_blank');
            }}
          >
            <input type="email" name="email" placeholder="your@email.com" required />
            <button type="submit" className="btn btn--solid">Subscribe</button>
          </form>
        </div>
      </section>
    </>
  );
}