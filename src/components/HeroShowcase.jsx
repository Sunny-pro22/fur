import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { formatINR } from '../utils/format.js';

const FALLBACK = [
  { id: 'f1', name: 'The Sovereign Lounge', category: 'Lounge Chair', price_inr: 385000, image_url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1200&q=80' },
  { id: 'f2', name: 'Aurum Three-Seater',   category: 'Sofa',         price_inr: 990000, image_url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=80' },
  { id: 'f3', name: 'Noir Marble Dining',   category: 'Dining',       price_inr: 690000, image_url: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=1200&q=80' },
  { id: 'f4', name: 'Verdant Velvet Chair', category: 'Armchair',     price_inr: 318000, image_url: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=1200&q=80' },
];

const FABRICS = [
  { name: 'Ivory Boucle',   color: '#E8E0D2' },
  { name: 'Cognac Leather', color: '#8B5A3C' },
  { name: 'Forest Velvet',  color: '#2E4238' },
  { name: 'Charcoal Wool',  color: '#2A2A2E' },
  { name: 'Brass Silk',     color: '#C9A961' },
];

const ROTATING_TEXT = [
  'FORTY YEARS OF CRAFT',
  'SINCE 1986 - FIRENZE',
  'HAND-FINISHED IN ITALY',
  'BUILT TO BE INHERITED',
  'BESPOKE COMMISSIONS',
];

const INTERVAL = 5000;
const ROTATE_EVERY = 2800;

const CSS = `
/* ============================================================
   HERO SHOWCASE — fully responsive
   Desktop : 520px cap, 4:3
   ≤1024   : 480px cap, 4:3
   ≤720    : 100% width, 4:5 portrait, caption stacks
   ≤480    : 3:4 taller portrait
   ≤360    : 2:3 tallest, decorative top row hidden
   Landscape≤500h: 5:3 wide, caption back to row
   ============================================================ */

.kjlhs {
  --kjlhs-gold: #C9A961;
  --kjlhs-gold-soft: rgba(201,169,97,0.35);
  --kjlhs-gold-faint: rgba(201,169,97,0.14);

  position: relative;
  width: 100%;
  max-width: 520px;
  min-width: 0;
  margin: 0 auto;
}

.kjlhs, .kjlhs *, .kjlhs *::before, .kjlhs *::after {
  box-sizing: border-box;
}

/* ---------- Frame ---------- */
.kjlhs-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 14px;
  overflow: hidden;
  background: #0a0a0b;
  box-shadow:
    0 0 0 1px var(--kjlhs-gold-faint),
    0 4px 14px rgba(0,0,0,0.08),
    0 28px 56px -18px rgba(0,0,0,0.22),
    0 0 100px -30px var(--kjlhs-gold-soft);
  isolation: isolate;
  will-change: clip-path, opacity;
}
.kjlhs-frame > * { position: absolute; }

.kjlhs-slide {
  inset: 0;
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
  will-change: opacity, transform, filter;
}
.kjlhs-slide--active { opacity: 1; pointer-events: auto; }

.kjlhs-slide .kjlhs-bg {
  position: absolute;
  inset: -60px;
  width: calc(100% + 120px);
  height: calc(100% + 120px);
  object-fit: cover;
  filter: blur(50px) saturate(0.75) brightness(0.42);
  transform: scale(1.08);
}
.kjlhs-slide .kjlhs-fg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
  display: block;
  z-index: 1;
  filter: saturate(0.96) contrast(1.04) brightness(1.02);
}

.kjlhs-overlay {
  inset: 0;
  background:
    linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.25) 32%, transparent 58%),
    radial-gradient(ellipse at 50% 25%, transparent 50%, rgba(0,0,0,0.28) 100%);
  pointer-events: none;
  z-index: 2;
}
.kjlhs-tint {
  inset: 0;
  background: var(--kjlhs-tint, transparent);
  opacity: 0.10;
  mix-blend-mode: soft-light;
  pointer-events: none;
  z-index: 3;
  transition: background 0.6s ease;
}
.kjlhs-frame::after {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px solid rgba(201,169,97,0.18);
  border-radius: 8px;
  pointer-events: none;
  z-index: 4;
}

/* ---------- Badge + rotating tagline ---------- */
.kjlhs-badge {
  top: 22px;
  left: 24px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(10,10,11,0.55);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(201,169,97,0.40);
  border-radius: 100px;
  font-size: 9px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #F4EFE6;
  font-weight: 600;
  z-index: 6;
  max-width: calc(58% - 20px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kjlhs-badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--kjlhs-gold);
  box-shadow: 0 0 0 3px rgba(201,169,97,0.28);
  flex-shrink: 0;
}

.kjlhs-rotating {
  top: 22px;
  right: 24px;
  height: 14px;
  min-width: 0;
  max-width: calc(42% - 20px);
  font-size: 9px;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--kjlhs-gold);
  font-weight: 600;
  z-index: 6;
  pointer-events: none;
  overflow: hidden;
  text-align: right;
  text-shadow: 0 1px 10px rgba(0,0,0,0.65);
}
.kjlhs-rotating-item {
  position: absolute;
  top: 0;
  right: 0;
  white-space: nowrap;
  will-change: transform, opacity;
}

/* ---------- Caption ---------- */
.kjlhs-caption {
  left: 24px;
  right: 24px;
  bottom: 22px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  color: #FFFFFF;
  z-index: 6;
}
.kjlhs-caption-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1 1 auto;
}
.kjlhs-cat {
  display: inline-block;
  font-size: 9px;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--kjlhs-gold);
  font-weight: 700;
  text-shadow: 0 1px 10px rgba(0,0,0,0.6);
  margin-bottom: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.kjlhs-name {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 1.55rem;
  margin: 0 0 4px;
  color: #FFFFFF;
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.15;
  text-shadow: 0 2px 16px rgba(0,0,0,0.55);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: break-word;
  word-break: break-word;
}
.kjlhs-price {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 1rem;
  color: #F5F0E4;
  opacity: 0.95;
  text-shadow: 0 1px 10px rgba(0,0,0,0.55);
  white-space: nowrap;
}
.kjlhs-bars {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  flex-wrap: wrap;
  padding-bottom: 4px;
}
.kjlhs-bar {
  width: 22px;
  height: 2px;
  background: rgba(255,255,255,0.38);
  border-radius: 100px;
  border: none;
  padding: 0;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;
}
.kjlhs-bar:hover { background: rgba(255,255,255,0.65); }
.kjlhs-bar--active {
  background: var(--kjlhs-gold);
  width: 36px;
  box-shadow: 0 0 10px rgba(201,169,97,0.7);
}

/* ---------- Progress ---------- */
.kjlhs-progress {
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: rgba(255,255,255,0.05);
  z-index: 7;
  pointer-events: none;
}
.kjlhs-progress-fill {
  height: 100%;
  background: linear-gradient(to right, #C9A961, #E4C77E);
  transform-origin: left center;
  transform: scaleX(0);
  box-shadow: 0 0 14px rgba(201,169,97,0.7);
}

/* ---------- Marquee ---------- */
.kjlhs-marquee {
  position: relative;
  margin-top: 16px;
  overflow: hidden;
  padding: 10px 0;
  border-top: 1px solid rgba(201,169,97,0.18);
  border-bottom: 1px solid rgba(201,169,97,0.18);
}
.kjlhs-marquee-track {
  display: inline-flex;
  white-space: nowrap;
  will-change: transform;
}
.kjlhs-marquee-item {
  display: inline-block;
  padding-right: 40px;
  font-size: 9px;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--kjlhs-gold);
  font-weight: 600;
}

/* ---------- Swatches ---------- */
.kjlhs-swatches {
  position: relative;
  margin-top: 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.kjlhs-swatches-label {
  font-size: 9px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #8F8A80;
  font-weight: 600;
}
.kjlhs-swatch-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.kjlhs-swatch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  outline: 1px solid rgba(0,0,0,0.1);
  outline-offset: 2px;
  transition: all 0.2s ease;
  cursor: pointer;
  flex-shrink: 0;
}
.kjlhs-swatch:hover { transform: scale(1.12); }
.kjlhs-swatch--active {
  border-color: var(--kjlhs-gold);
  outline-color: var(--kjlhs-gold);
}
.kjlhs-fabric-name {
  font-size: 11px;
  color: var(--kjlhs-gold);
  font-style: italic;
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-weight: 500;
}

/* ============================================================
   TABLET — ≤ 1024px
   ============================================================ */
@media (max-width: 1024px) {
  .kjlhs { max-width: 480px; }
}

/* ============================================================
   MOBILE — ≤ 720px
   ============================================================ */
@media (max-width: 720px) {
  .kjlhs { max-width: 100%; }

  .kjlhs-frame {
    aspect-ratio: 4 / 5;             /* portrait */
    border-radius: 10px;
    box-shadow:
      0 0 0 1px var(--kjlhs-gold-faint),
      0 4px 14px rgba(0,0,0,0.10),
      0 20px 44px -14px rgba(0,0,0,0.22),
      0 0 70px -20px var(--kjlhs-gold-soft);
  }
  .kjlhs-frame::after { inset: 8px; border-radius: 6px; }

  .kjlhs-slide .kjlhs-bg { filter: blur(30px) saturate(0.75) brightness(0.42); }

  .kjlhs-badge {
    top: 14px; left: 14px;
    font-size: 8px;
    padding: 5px 10px;
    letter-spacing: 0.20em;
    gap: 6px;
    max-width: calc(58% - 20px);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }
  .kjlhs-badge-dot {
    width: 5px; height: 5px;
    box-shadow: 0 0 0 2px rgba(201,169,97,0.28);
  }

  .kjlhs-rotating {
    top: 14px; right: 14px;
    font-size: 8px;
    letter-spacing: 0.18em;
    max-width: calc(42% - 14px);
    height: 12px;
  }

  .kjlhs-caption {
    left: 16px; right: 16px; bottom: 16px;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .kjlhs-caption-text { width: 100%; }

  .kjlhs-cat { font-size: 8px; letter-spacing: 0.22em; margin-bottom: 5px; }
  .kjlhs-name { font-size: 1.25rem; }
  .kjlhs-price { font-size: 0.92rem; }

  .kjlhs-bars {
    padding-bottom: 0;
    width: 100%;
    justify-content: flex-start;
  }
  .kjlhs-bar { width: 20px; }
  .kjlhs-bar--active { width: 32px; }

  .kjlhs-marquee { margin-top: 12px; padding: 8px 0; }
  .kjlhs-marquee-item { font-size: 8px; letter-spacing: 0.22em; padding-right: 28px; }

  .kjlhs-swatches { margin-top: 14px; gap: 10px; }
  .kjlhs-swatches-label { font-size: 8px; }
  .kjlhs-swatch { width: 24px; height: 24px; }
  .kjlhs-fabric-name { font-size: 10px; }
}

/* ============================================================
   SMALL PHONE — ≤ 480px
   ============================================================ */
@media (max-width: 480px) {
  .kjlhs-frame { aspect-ratio: 3 / 4; }

  .kjlhs-badge {
    font-size: 7px;
    padding: 4px 8px;
    letter-spacing: 0.16em;
    top: 12px; left: 12px;
    max-width: calc(60% - 16px);
  }
  .kjlhs-rotating {
    font-size: 7px;
    letter-spacing: 0.14em;
    top: 12px; right: 12px;
    max-width: calc(40% - 12px);
    height: 11px;
  }

  .kjlhs-caption { left: 12px; right: 12px; bottom: 12px; gap: 10px; }
  .kjlhs-cat { font-size: 7.5px; margin-bottom: 4px; }
  .kjlhs-name { font-size: 1.15rem; line-height: 1.2; }
  .kjlhs-price { font-size: 0.85rem; }

  .kjlhs-bar { width: 16px; }
  .kjlhs-bar--active { width: 26px; }

  .kjlhs-marquee { margin-top: 10px; padding: 7px 0; }
  .kjlhs-marquee-item { font-size: 7.5px; padding-right: 22px; }

  .kjlhs-swatches { margin-top: 12px; gap: 8px; }
  .kjlhs-swatch { width: 22px; height: 22px; }
  .kjlhs-fabric-name { font-size: 9.5px; }
}

/* ============================================================
   TINY PHONE — ≤ 360px
   ============================================================ */
@media (max-width: 360px) {
  .kjlhs-frame { aspect-ratio: 2 / 3; }
  .kjlhs-frame::after { inset: 6px; }

  /* decorative top row would eat caption space — hide it */
  .kjlhs-badge,
  .kjlhs-rotating { display: none; }

  .kjlhs-name { font-size: 1.05rem; }
  .kjlhs-price { font-size: 0.82rem; }
  .kjlhs-cat { font-size: 7px; letter-spacing: 0.18em; }

  .kjlhs-bar { width: 14px; }
  .kjlhs-bar--active { width: 22px; }
}

/* ============================================================
   LANDSCAPE PHONE — short viewport
   ============================================================ */
@media (max-height: 500px) and (orientation: landscape) {
  .kjlhs-frame { aspect-ratio: 5 / 3; }
  .kjlhs-frame::after { inset: 6px; }

  .kjlhs-caption {
    flex-direction: row;
    align-items: flex-end;
    left: 16px; right: 16px; bottom: 12px;
    gap: 12px;
  }
  .kjlhs-name { font-size: 1.1rem; -webkit-line-clamp: 1; }
  .kjlhs-price { font-size: 0.85rem; }
  .kjlhs-cat { font-size: 8px; }
  .kjlhs-bars { width: auto; padding-bottom: 3px; }

  .kjlhs-badge { top: 10px; left: 10px; font-size: 7px; padding: 4px 8px; }
  .kjlhs-rotating { top: 10px; right: 10px; font-size: 7px; letter-spacing: 0.16em; }
  .kjlhs-marquee { margin-top: 10px; padding: 6px 0; }
  .kjlhs-marquee-item { font-size: 8px; }
}

/* ============================================================
   REDUCED MOTION
   ============================================================ */
@media (prefers-reduced-motion: reduce) {
  .kjlhs-tint,
  .kjlhs-bar,
  .kjlhs-swatch { transition: none !important; }
}
`;

export default function HeroShowcase({ products = [] }) {
  const slides = useMemo(
    () => (products.length >= 3 ? products.slice(0, 4) : FALLBACK),
    [products]
  );
  const [index, setIndex] = useState(0);
  const [fabric, setFabric] = useState(FABRICS[0]);

  const frameRef = useRef(null);
  const slidesRef = useRef([]);
  const captionRef = useRef(null);
  const catRef = useRef(null);
  const nameRef = useRef(null);
  const priceRef = useRef(null);
  const progressRef = useRef(null);
  const badgeRef = useRef(null);
  const rotatingItemsRef = useRef([]);
  const marqueeRef = useRef(null);
  const swatchesRef = useRef(null);

  const isAnimatingRef = useRef(false);
  const progressTweenRef = useRef(null);
  const marqueeTweenRef = useRef(null);
  const rotateTimerRef = useRef(null);

  const active = slides[index] ?? slides[0];

  const goTo = (nextIdx) => {
    if (isAnimatingRef.current || nextIdx === index || !slides[nextIdx]) return;
    isAnimatingRef.current = true;
    const prevSlide = slidesRef.current[index];
    const nextSlide = slidesRef.current[nextIdx];

    if (progressTweenRef.current) progressTweenRef.current.kill();
    gsap.set(progressRef.current, { scaleX: 0 });

    gsap.to([catRef.current, nameRef.current, priceRef.current], {
      y: -14, opacity: 0, duration: 0.3, stagger: 0.05, ease: 'power2.in',
    });
    gsap.to(prevSlide, {
      scale: 1.12, opacity: 0, filter: 'blur(10px)', duration: 0.9, ease: 'power2.inOut',
    });
    gsap.set(nextSlide, { scale: 1.14, opacity: 0, filter: 'blur(10px)', zIndex: 3 });
    gsap.to(nextSlide, {
      scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1.15, ease: 'power3.out',
      onComplete: () => {
        if (prevSlide) gsap.set(prevSlide, { zIndex: 1 });
        isAnimatingRef.current = false;
      },
    });

    setTimeout(() => {
      setIndex(nextIdx);
      setTimeout(() => {
        gsap.fromTo(captionRef.current,
          { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' });
        gsap.fromTo([catRef.current, nameRef.current, priceRef.current],
          { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out' });
      }, 60);
    }, 320);

    progressTweenRef.current = gsap.fromTo(progressRef.current,
      { scaleX: 0 }, { scaleX: 1, duration: INTERVAL / 1000, ease: 'none' });
  };

  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.25 });
    tl.fromTo(frameRef.current,
      { clipPath: 'inset(100% 0 0 0)', opacity: 0 },
      { clipPath: 'inset(0% 0 0 0)', opacity: 1, duration: 1.3, ease: 'power4.out' });
    tl.fromTo(slidesRef.current[0],
      { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, '-=1.2');
    tl.fromTo(badgeRef.current,
      { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=1.0');
    tl.fromTo(captionRef.current,
      { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, '-=0.7');
    tl.fromTo([catRef.current, nameRef.current, priceRef.current],
      { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.09, ease: 'power2.out' }, '-=0.5');
    tl.fromTo(swatchesRef.current,
      { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.4');

    progressTweenRef.current = gsap.fromTo(progressRef.current,
      { scaleX: 0 }, { scaleX: 1, duration: INTERVAL / 1000, ease: 'none' });

    return () => { tl.kill(); };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => goTo((index + 1) % slides.length), INTERVAL);
    return () => clearInterval(t);
  }, [index, slides.length]);

  useEffect(() => {
    const items = rotatingItemsRef.current.filter(Boolean);
    if (items.length < 2) return;
    items.forEach((el, i) => gsap.set(el, { y: i === 0 ? 0 : 30, opacity: i === 0 ? 1 : 0 }));
    let current = 0;
    rotateTimerRef.current = setInterval(() => {
      const prev = items[current];
      const next = items[(current + 1) % items.length];
      gsap.to(prev, { y: -30, opacity: 0, duration: 0.5, ease: 'power2.in' });
      gsap.killTweensOf(next);
      gsap.fromTo(next, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', delay: 0.25 });
      current = (current + 1) % items.length;
    }, ROTATE_EVERY);
    return () => { if (rotateTimerRef.current) clearInterval(rotateTimerRef.current); };
  }, []);

  useEffect(() => {
    if (!marqueeRef.current) return;
    const track = marqueeRef.current.querySelector('.kjlhs-marquee-track');
    if (!track) return;
    track.innerHTML = track.innerHTML + track.innerHTML;
    marqueeTweenRef.current = gsap.to(track, { x: '-50%', duration: 24, repeat: -1, ease: 'none' });
    return () => { if (marqueeTweenRef.current) marqueeTweenRef.current.kill(); };
  }, []);

  const changeFabric = (f) => {
    setFabric(f);
    if (frameRef.current) {
      gsap.fromTo(frameRef.current,
        { filter: 'brightness(1.12) saturate(1.1)' },
        { filter: 'brightness(1) saturate(1)', duration: 0.7, ease: 'power2.out' });
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="kjlhs" style={{ '--kjlhs-tint': fabric.color }}>
        <div ref={frameRef} className="kjlhs-frame">
          {slides.map((s, i) => (
            <div
              key={s.id ?? i}
              ref={(el) => (slidesRef.current[i] = el)}
              className={'kjlhs-slide ' + (i === index ? 'kjlhs-slide--active' : '')}
            >
              <img className="kjlhs-bg" src={s.image_url} alt="" aria-hidden="true" />
              <img className="kjlhs-fg" src={s.image_url} alt={s.name} loading={i === 0 ? 'eager' : 'lazy'} />
            </div>
          ))}
          <div className="kjlhs-overlay" />
          <div className="kjlhs-tint" />
          <div ref={badgeRef} className="kjlhs-badge">
            <span className="kjlhs-badge-dot" /> Collection 2026
          </div>
          <div className="kjlhs-rotating">
            {ROTATING_TEXT.map((text, i) => (
              <span key={i} ref={(el) => (rotatingItemsRef.current[i] = el)} className="kjlhs-rotating-item">
                {text}
              </span>
            ))}
          </div>
          <div ref={captionRef} className="kjlhs-caption">
            <div className="kjlhs-caption-text">
              <span ref={catRef} className="kjlhs-cat">{active.category}</span>
              <h3 ref={nameRef} className="kjlhs-name">{active.name}</h3>
              <span ref={priceRef} className="kjlhs-price">{formatINR(active.price_inr)}</span>
            </div>
            <div className="kjlhs-bars">
              {slides.map((_, i) => (
                <button
                  key={i}
                  aria-label={'Show slide ' + (i + 1)}
                  onClick={() => goTo(i)}
                  className={'kjlhs-bar ' + (i === index ? 'kjlhs-bar--active' : '')}
                />
              ))}
            </div>
          </div>
          <div className="kjlhs-progress"><div ref={progressRef} className="kjlhs-progress-fill" /></div>
        </div>
        <div ref={marqueeRef} className="kjlhs-marquee">
          <div className="kjlhs-marquee-track">
            <span className="kjlhs-marquee-item">
              SINCE 1986 - FORTY YEARS OF CRAFT - HAND-FINISHED - FIRENZE - ITALY - BESPOKE - LIFETIME WARRANTY
            </span>
          </div>
        </div>
        <div ref={swatchesRef} className="kjlhs-swatches">
          <span className="kjlhs-swatches-label">Upholstery</span>
          <div className="kjlhs-swatch-row">
            {FABRICS.map((s) => (
              <button
                key={s.name}
                className={'kjlhs-swatch ' + (fabric.name === s.name ? 'kjlhs-swatch--active' : '')}
                style={{ background: s.color }}
                title={s.name}
                onClick={() => changeFabric(s)}
              />
            ))}
          </div>
          <span className="kjlhs-fabric-name">{fabric.name}</span>
        </div>
      </div>
    </>
  );
}
