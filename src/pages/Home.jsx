import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeader from '../components/SectionHeader.jsx';
import WhatsAppIcon from '../components/WhatsAppIcon.jsx';
import { useProducts } from '../hooks/useProducts.js';
import { useWorks } from '../hooks/useWorks.js';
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

const BG_IMAGES = [
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1920&q=80', // Sofa
  'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1920&q=80', // Lounge
  'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=1920&q=80', // Dining
  'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=1920&q=80', // Chair
];

export default function Home() {
  const { products, loading } = useProducts();
  const { works } = useWorks();
  const featured = products.slice(0, 8);
  const featuredWorks = works.filter((w) => w.featured).slice(0, 3);

  const bgRefs = useRef([]);
  const heroTextRef = useRef(null);

  // 1. Cool Cinematic Background Animations
  useEffect(() => {
    const imgs = bgRefs.current.filter(Boolean);
    if (!imgs.length) return;

    // Set initial state for all images
    imgs.forEach((img) => gsap.set(img, { opacity: 0, scale: 1.1, zIndex: 0 }));

    let current = 0;
    // Faster interval: 4000ms (4 seconds)
    const INTERVAL = 4000; 

    const playNext = () => {
      const prev = imgs[current];
      const nextIdx = (current + 1) % imgs.length;
      const next = imgs[nextIdx];

      // Bring next image to the front
      gsap.set(next, { zIndex: 2 });
      
      // Fade out previous image smoothly
      gsap.to(prev, { opacity: 0, duration: 2, ease: 'power2.inOut' });

      // Apply a different cool animation based on the current index
      const animType = current % 4;

      if (animType === 0) {
        // Animation 1: Pan Right + Zoom Out
        gsap.fromTo(next, 
          { opacity: 0, scale: 1.2, x: '-5%' }, 
          { opacity: 1, scale: 1.05, x: '0%', duration: 2.5, ease: 'power2.out' }
        );
      } else if (animType === 1) {
        // Animation 2: Pan Left + Zoom In
        gsap.fromTo(next, 
          { opacity: 0, scale: 1, x: '5%' }, 
          { opacity: 1, scale: 1.15, x: '0%', duration: 2.5, ease: 'power2.out' }
        );
      } else if (animType === 2) {
        // Animation 3: Vertical Curtain Reveal + Slow Zoom
        gsap.fromTo(next, 
          { opacity: 1, clipPath: 'inset(100% 0 0 0)', scale: 1.15 }, 
          { opacity: 1, clipPath: 'inset(0% 0 0 0)', scale: 1.05, duration: 2.5, ease: 'power3.inOut' }
        );
      } else {
        // Animation 4: Vertical Pan Down + Zoom
        gsap.fromTo(next, 
          { opacity: 0, scale: 1.1, y: '-5%' }, 
          { opacity: 1, scale: 1.05, y: '0%', duration: 2.5, ease: 'power2.out' }
        );
      }

      // Reset previous image after it fades out so it doesn't leak into next cycle
      setTimeout(() => {
        gsap.set(prev, { zIndex: 0, clipPath: 'none', x: 0, y: 0, scale: 1.1 });
      }, 2500);

      current = nextIdx;
    };

    playNext(); // Start immediately
    const interval = setInterval(playNext, INTERVAL);

    return () => clearInterval(interval);
  }, []);

  // 2. Premium Hero Text Entrance Animation
  useEffect(() => {
    if (!heroTextRef.current) return;
    
    // Find all animatable elements inside the hero text container
    const elements = heroTextRef.current.querySelectorAll('.anim-up');
    
    gsap.fromTo(elements, 
      { y: 40, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 1.2, stagger: 0.15, ease: 'power3.out', delay: 0.2 }
    );
  }, []);

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="hero">
        
        {/* Background Animated Images */}
        <div className="hero__bg">
          {BG_IMAGES.map((src, i) => (
            <img 
              key={i} 
              ref={(el) => (bgRefs.current[i] = el)} 
              src={src} 
              alt="Furniture background" 
              className="hero__bg-img" 
            />
          ))}
          <div className="hero__overlay" />
        </div>

        <div className="hero__inner">
          <div className="hero__copy" ref={heroTextRef} style={{ textAlign: 'center', margin: '0 auto', maxWidth: '800px' }}>
            
            <div className="eyebrow anim-up" style={{ justifyContent: 'center' }}>
              <span className="eyebrow__line" />
              Handcrafted since 1986
              <span className="eyebrow__line" />
            </div>
            
            <h1 className="hero__title anim-up" style={{ color: '#FFFFFF' }}>
              Furniture that
              <br />
              outlives <em>trends.</em>
            </h1>
            
            <p className="hero__sub anim-up" style={{ color: '#E2E8E4', margin: '0 auto 34px' }}>
              Four decades of obsessive craftsmanship. Every curve, joint and stitch
              is finished by hand in our atelier — then delivered to your door,
              anywhere in the world.
            </p>

            <div className="hero__cta anim-up" style={{ justifyContent: 'center' }}>
              <Link to="/collection" className="btn btn--solid">Explore the Collection</Link>
              <a
                href={waLink('Hi! I would like a private consultation with KJL Furnitures.')}
                target="_blank" rel="noreferrer" className="btn btn--ghost"
                style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)' }}
              >
                Book a Consultation
              </a>
            </div>

            <div className="hero__stats anim-up" style={{ justifyContent: 'center' }}>
              <div><strong style={{ color: '#FFFFFF' }}>40</strong><span style={{ color: '#A0B0A8' }}>Years of craft</span></div>
              <div className="hero__stats-div" style={{ background: 'rgba(255,255,255,0.2)' }} />
              <div><strong style={{ color: '#FFFFFF' }}>68</strong><span style={{ color: '#A0B0A8' }}>Cities served</span></div>
              <div className="hero__stats-div" style={{ background: 'rgba(255,255,255,0.2)' }} />
              <div><strong style={{ color: '#FFFFFF' }}>100%</strong><span style={{ color: '#A0B0A8' }}>Hand finished</span></div>
            </div>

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
        <div className="press__inner">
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
        <SectionHeader
          eyebrow="Shop by room"
          title={<>Rooms <em>we love.</em></>}
          sub="Four collections, one philosophy — pieces built to be inherited."
        />
        <div className="categories__grid">
          {CATEGORIES.map((c) => (
            <Link to="/collection" key={c.name} className="category-tile">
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
        <SectionHeader
          eyebrow="The Collection"
          title={<>Pieces worth <em>passing down.</em></>}
          sub="A curated selection of our most-loved designs — available in your choice of hardwood and upholstery."
        />
        {loading ? (
          <div className="loading-row">Loading collection…</div>
        ) : (
          <div className="grid">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
        <div className="collection__more">
          <Link to="/collection" className="btn btn--solid">View Full Collection</Link>
        </div>
      </section>

      {/* ============ FEATURED WORKS ============ */}
      {featuredWorks.length > 0 && (
        <section className="works-section">
          <SectionHeader
            eyebrow="Past Works"
            title={<>Recent <em>commissions.</em></>}
            sub="A glimpse at the spaces we've had the privilege to furnish."
          />
          <div className="works-grid">
            {featuredWorks.map((w) => (
              <Link to="/works" key={w.id} className="work-card">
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
          <div className="collection__more">
            <Link to="/works" className="btn btn--ghost">View All Works</Link>
          </div>
        </section>
      )}

      {/* ============ PROCESS ============ */}
      <section className="process">
        <div className="process__inner">
          <div className="process__left">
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
            {PROCESS.map((p) => (
              <div className="process-step" key={p.step}>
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
          <div><strong>40</strong><span>Years of craft</span></div>
          <div><strong>12,000+</strong><span>Pieces delivered</span></div>
          <div><strong>68</strong><span>Cities served</span></div>
          <div><strong>120</strong><span>Master artisans</span></div>
        </div>
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="testimonials">
        <SectionHeader eyebrow="Voices" title={<>What our clients <em>say.</em></>} />
        <div className="testimonials__grid">
          {TESTIMONIALS.map((t, i) => (
            <div className="testimonial" key={i}>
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
        <SectionHeader eyebrow="The Journal" title={<>Stories from the <em>Workshop.</em></>} />
        <div className="journal__grid">
          {JOURNAL.map((j, i) => (
            <article className="journal-card" key={i}>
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
        <div className="newsletter__inner">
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