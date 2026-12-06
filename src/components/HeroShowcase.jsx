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
  'SINCE 1986 · FIRENZE',
  'HAND-FINISHED IN ITALY',
  'BUILT TO BE INHERITED',
  'BESPOKE COMMISSIONS',
];

const INTERVAL = 2000;
const ROTATE_EVERY = 2000;

const CSS = `
.kjlhs {
  position: relative;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  margin: 0 auto;
  --kjlhs-accent:        #1E5E43;
  --kjlhs-accent-2:      #2D7A5A;
  --kjlhs-accent-soft:   rgba(30, 94, 67, 0.35);
  --kjlhs-accent-faint:  rgba(30, 94, 67, 0.14);
  --kjlhs-accent-border: rgba(30, 94, 67, 0.22);
}

@keyframes kjlhs-frame-in {
  from { clip-path: inset(100% 0 0 0); opacity: 0; }
  to   { clip-path: inset(0% 0% 0% 0%);  opacity: 1; }
}

/* Frame — aspect ratio changed to landscape on mobile so it fits the image */
.kjlhs-frame {
  position: relative;
  width: 100%;
  padding-top: 75%; 
  border-radius: 4px;
  overflow: hidden;
  background: #0a1410;
  box-shadow:
    0 0 0 1px var(--kjlhs-accent-faint),
    0 4px 14px rgba(0, 0, 0, 0.08),
    0 32px 64px -20px rgba(0, 0, 0, 0.28),
    0 0 120px -40px var(--kjlhs-accent-soft);
  isolation: isolate;
  animation: kjlhs-frame-in 1.3s cubic-bezier(0.22,1,0.36,1) 0.2s both;
  box-sizing: border-box;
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
  inset: -80px;
  width: calc(100% + 160px);
  height: calc(100% + 160px);
  object-fit: cover;
  filter: blur(60px) saturate(0.7) brightness(0.38);
  transform: scale(1.1);
}
.kjlhs-slide .kjlhs-fg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover; /* Changed to cover so it fills the frame entirely */
  object-position: center;
  display: block;
  z-index: 1;
  filter: saturate(0.96) contrast(1.04) brightness(1.02);
  transform-origin: center center;
  will-change: transform;
}

.kjlhs-overlay {
  inset: 0;
  background:
    linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.22) 32%, transparent 58%),
    radial-gradient(ellipse at 50% 25%, transparent 50%, rgba(0,0,0,0.32) 100%);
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

.kjlhs-frame::before {
  content: '';
  position: absolute;
  inset: 14px;
  border: 1px solid var(--kjlhs-accent-border);
  border-radius: 2px;
  pointer-events: none;
  z-index: 4;
}

.kjlhs-corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border-color: var(--kjlhs-accent);
  opacity: 0.55;
  z-index: 5;
  pointer-events: none;
}
.kjlhs-corner--tl { top: 10px; left: 10px;  border-top: 1px solid; border-left: 1px solid; }
.kjlhs-corner--tr { top: 10px; right: 10px; border-top: 1px solid; border-right: 1px solid; }
.kjlhs-corner--bl { bottom: 10px; left: 10px;  border-bottom: 1px solid; border-left: 1px solid; }
.kjlhs-corner--br { bottom: 10px; right: 10px; border-bottom: 1px solid; border-right: 1px solid; }

.kjlhs-badge {
  top: 22px; left: 24px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(10, 20, 16, 0.55);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(30, 94, 67, 0.40);
  border-radius: 100px;
  font-size: 9px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #E8F0EA;
  font-weight: 600;
  z-index: 6;
}
.kjlhs-badge-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--kjlhs-accent);
  box-shadow: 0 0 0 3px rgba(30, 94, 67, 0.28);
  animation: kjlhs-pulse 2.4s ease-in-out infinite;
}
@keyframes kjlhs-pulse {
  0%, 100% { box-shadow: 0 0 0 3px rgba(30, 94, 67, 0.28); }
  50%      { box-shadow: 0 0 0 8px rgba(30, 94, 67, 0.05); }
}

.kjlhs-rotating {
  top: 22px; right: 24px;
  height: 14px;
  min-width: 200px;
  font-size: 9px;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--kjlhs-accent-2);
  font-weight: 600;
  z-index: 6;
  pointer-events: none;
  overflow: hidden;
  text-align: right;
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.7);
}
.kjlhs-rotating-item {
  position: absolute;
  top: 0; right: 0;
  white-space: nowrap;
  will-change: transform, opacity;
}

.kjlhs-caption {
  left: 24px; right: 24px; bottom: 22px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  color: #FFFFFF;
  z-index: 6;
}
.kjlhs-caption-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }

.kjlhs-cat {
  display: inline-block;
  font-size: 9px;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: #9CE0BE;
  font-weight: 700;
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.6);
  margin-bottom: 6px;
}
.kjlhs-name {
  font-family: 'Fraunces', 'Cormorant Garamond', Georgia, serif;
  font-size: 1.7rem;
  margin: 0 0 4px;
  color: #FFFFFF;
  font-weight: 500;
  letter-spacing: -0.015em;
  line-height: 1.12;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.55);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.kjlhs-price {
  font-family: 'Fraunces', 'Cormorant Garamond', Georgia, serif;
  font-size: 1.05rem;
  color: #F5F0E4;
  opacity: 0.95;
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.55);
}

.kjlhs-bars {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  padding-bottom: 4px;
}
.kjlhs-bar {
  width: 22px;
  height: 2px;
  background: rgba(255, 255, 255, 0.38);
  border-radius: 100px;
  border: none;
  padding: 0;
  cursor: pointer;
  transition: all 0.3s ease;
}
.kjlhs-bar:hover { background: rgba(255, 255, 255, 0.65); }
.kjlhs-bar--active {
  background: #9CE0BE;
  width: 36px;
  box-shadow: 0 0 12px var(--kjlhs-accent-soft);
}

.kjlhs-progress {
  top: 0; left: 0; right: 0;
  height: 2px;
  background: rgba(255, 255, 255, 0.05);
  z-index: 7;
  pointer-events: none;
}
.kjlhs-progress-fill {
  height: 100%;
  background: linear-gradient(to right, #2D7A5A, #6AD4A8);
  transform-origin: left center;
  transform: scaleX(0);
  box-shadow: 0 0 14px rgba(45, 122, 90, 0.75);
}

.kjlhs-marquee {
  position: relative;
  margin-top: 18px;
  overflow: hidden;
  padding: 12px 0;
  border-top: 1px solid var(--kjlhs-accent-faint);
  border-bottom: 1px solid var(--kjlhs-accent-faint);
  -webkit-mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
          mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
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
  color: var(--kjlhs-accent-2);
  font-weight: 600;
}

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
  color: var(--muted, #6B7568);
  font-weight: 600;
}
.kjlhs-swatch-row { display: flex; gap: 8px; flex-wrap: wrap; }
.kjlhs-swatch {
  width: 26px; height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  outline: 1px solid rgba(0, 0, 0, 0.15);
  outline-offset: 2px;
  transition: all 0.2s ease;
  cursor: pointer;
  will-change: transform;
  flex-shrink: 0;
}
.kjlhs-swatch:hover { transform: scale(1.12); }
.kjlhs-swatch--active {
  border-color: var(--kjlhs-accent);
  outline-color: var(--kjlhs-accent);
  box-shadow: 0 0 0 3px var(--kjlhs-accent-faint);
}
.kjlhs-fabric-name {
  font-size: 11px;
  color: var(--kjlhs-accent-2);
  font-style: italic;
  font-family: 'Fraunces', 'Cormorant Garamond', Georgia, serif;
  font-weight: 500;
}

/* ============================================================
   RESPONSIVE FIXES
   ============================================================ */
@media (max-width: 1024px) {
  .kjlhs-frame { padding-top: 75%; }
}

@media (max-width: 720px) {
  /* Keep it landscape (like the image) instead of vertical */
  .kjlhs-frame { 
    padding-top: 80%; 
    border-radius: 3px;
  }
  .kjlhs-frame::before { inset: 10px; }
  .kjlhs-corner { width: 16px; height: 16px; }
  .kjlhs-corner--tl { top: 7px; left: 7px; }
  .kjlhs-corner--tr { top: 7px; right: 7px; }
  .kjlhs-corner--bl { bottom: 7px; left: 7px; }
  .kjlhs-corner--br { bottom: 7px; right: 7px; }

  .kjlhs-rotating { display: none; }

  .kjlhs-badge {
    top: 14px; left: 14px;
    font-size: 8px;
    padding: 5px 10px;
    gap: 6px;
  }
  .kjlhs-badge-dot { width: 5px; height: 5px; }

  .kjlhs-caption {
    left: 16px; right: 16px; bottom: 16px;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  .kjlhs-caption-text { flex: 1; width: 100%; }
  .kjlhs-cat { font-size: 8px; letter-spacing: 0.22em; margin-bottom: 4px; }
  .kjlhs-name { font-size: 1.3rem; }
  .kjlhs-price { font-size: 0.9rem; }
  .kjlhs-bars { justify-content: flex-end; padding-bottom: 0; width: 100%; }
  .kjlhs-bar { width: 18px; }
  .kjlhs-bar--active { width: 28px; }

  .kjlhs-marquee { margin-top: 14px; padding: 10px 0; }
  .kjlhs-marquee-item { font-size: 8px; letter-spacing: 0.22em; padding-right: 30px; }

  .kjlhs-swatches { margin-top: 14px; gap: 10px; }
  .kjlhs-swatches-label { font-size: 8px; letter-spacing: 0.18em; }
  .kjlhs-swatch { width: 24px; height: 24px; }
  .kjlhs-fabric-name { font-size: 10px; }
}

@media (max-width: 480px) {
  .kjlhs-frame { padding-top: 85%; }
  .kjlhs-frame::before { inset: 8px; }
  .kjlhs-name { font-size: 1.15rem; }
  .kjlhs-price { font-size: 0.85rem; }
  .kjlhs-cat { font-size: 7.5px; }
  .kjlhs-badge { font-size: 7.5px; padding: 4px 8px; top: 12px; left: 12px; }
  .kjlhs-badge-dot { width: 4px; height: 4px; }
  .kjlhs-caption { left: 14px; right: 14px; bottom: 14px; }
  .kjlhs-bars { gap: 4px; }
  .kjlhs-bar { width: 14px; height: 2px; }
  .kjlhs-bar--active { width: 22px; }
  .kjlhs-swatch { width: 22px; height: 22px; }
  .kjlhs-swatches { gap: 8px; }
  .kjlhs-fabric-name { font-size: 9.5px; }
  .kjlhs-marquee { margin-top: 12px; padding: 8px 0; }
  .kjlhs-marquee-item { font-size: 7.5px; letter-spacing: 0.18em; padding-right: 24px; }
}

@media (max-width: 360px) {
  .kjlhs-name { font-size: 1.05rem; }
  .kjlhs-cat { font-size: 7px; letter-spacing: 0.18em; }
  .kjlhs-price { font-size: 0.8rem; }
  .kjlhs-swatch { width: 20px; height: 20px; }
  .kjlhs-swatches-label { display: none; }
  .kjlhs-badge { font-size: 7px; padding: 4px 7px; }
}
`;

export default function HeroShowcase({ products = [] }) {
  const slides = useMemo(
    () => (products.length >= 3 ? products.slice(0, 4) : FALLBACK),
    [products]
  );
  const [index, setIndex] = useState(0);
  const [fabric, setFabric] = useState(FABRICS[0]);

  const slidesRef        = useRef([]);
  const captionRef       = useRef(null);
  const catRef           = useRef(null);
  const nameRef          = useRef(null);
  const priceRef         = useRef(null);
  const progressRef      = useRef(null);
  const rotatingItemsRef = useRef([]);
  const marqueeRef       = useRef(null);

  const isAnimatingRef = useRef(false);
  const progressTweenRef = useRef(null);
  const marqueeTweenRef = useRef(null);
  const rotateTimerRef = useRef(null);
  const kenBurnsRef = useRef(null);

  const active = slides[index] ?? slides[0];

  const goTo = (nextIdx) => {
    if (isAnimatingRef.current || nextIdx === index || !slides[nextIdx]) return;
    isAnimatingRef.current = true;

    const prevSlide = slidesRef.current[index];
    const nextSlide = slidesRef.current[nextIdx];

    if (progressTweenRef.current) progressTweenRef.current.kill();
    if (kenBurnsRef.current)      kenBurnsRef.current.kill();

    gsap.to([catRef.current, nameRef.current, priceRef.current], {
      y: -18, opacity: 0, duration: 0.32, stagger: 0.05, ease: 'power2.in',
    });
    gsap.to(prevSlide, {
      opacity: 0, scale: 1.14, filter: 'blur(14px)', duration: 1.1, ease: 'power2.inOut',
    });
    gsap.set(nextSlide, {
      zIndex: 3, opacity: 1, scale: 1.14, filter: 'blur(14px)',
      clipPath: 'inset(0% 100% 0% 0%)',
    });
    gsap.to(nextSlide, {
      clipPath: 'inset(0% 0% 0% 0%)', scale: 1, filter: 'blur(0px)',
      duration: 1.3, ease: 'power3.inOut',
      onComplete: () => { if (prevSlide) gsap.set(prevSlide, { zIndex: 1 }); },
    });

    setTimeout(() => {
      setIndex(nextIdx);
      setTimeout(() => {
        gsap.fromTo(captionRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' });
        gsap.fromTo([catRef.current, nameRef.current, priceRef.current], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out' });
        const img = nextSlide.querySelector('.kjlhs-fg');
        if (img) {
          gsap.set(img, { scale: 1 });
          kenBurnsRef.current = gsap.to(img, { scale: 1.06, duration: INTERVAL / 1000, ease: 'none' });
        }
      }, 80);
    }, 380);

    progressTweenRef.current = gsap.fromTo(progressRef.current,
      { scaleX: 0 }, { scaleX: 1, duration: INTERVAL / 1000, ease: 'none' });

    setTimeout(() => { isAnimatingRef.current = false; }, 1400);
  };

  useEffect(() => {
    const firstImg = slidesRef.current[0]?.querySelector('.kjlhs-fg');
    if (firstImg) {
      kenBurnsRef.current = gsap.to(firstImg, {
        scale: 1.06, duration: INTERVAL / 1000, ease: 'none', delay: 2,
      });
    }
    progressTweenRef.current = gsap.fromTo(progressRef.current,
      { scaleX: 0 }, { scaleX: 1, duration: INTERVAL / 1000, ease: 'none', delay: 1 });

    return () => {
      if (progressTweenRef.current) progressTweenRef.current.kill();
      if (kenBurnsRef.current)      kenBurnsRef.current.kill();
    };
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
      gsap.to(prev, { y: -30, opacity: 0, filter: 'blur(4px)', duration: 0.5, ease: 'power2.in' });
      gsap.killTweensOf(next);
      gsap.fromTo(next, { y: 30, opacity: 0, filter: 'blur(4px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power2.out', delay: 0.25 });
      current = (current + 1) % items.length;
    }, ROTATE_EVERY);
    return () => { if (rotateTimerRef.current) clearInterval(rotateTimerRef.current); };
  }, []);

  useEffect(() => {
    if (!marqueeRef.current) return;
    const track = marqueeRef.current.querySelector('.kjlhs-marquee-track');
    if (!track) return;
    track.innerHTML = track.innerHTML + track.innerHTML;
    marqueeTweenRef.current = gsap.to(track, { x: '-50%', duration: 26, repeat: -1, ease: 'none' });
    return () => { if (marqueeTweenRef.current) marqueeTweenRef.current.kill(); };
  }, []);

  const changeFabric = (e, f) => {
    setFabric(f);
    if (e?.currentTarget) {
      gsap.fromTo(e.currentTarget, { scale: 1 }, { scale: 1.25, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' });
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="kjlhs" style={{ '--kjlhs-tint': fabric.color }}>
        <div className="kjlhs-frame">
          {slides.map((s, i) => (
            <div key={s.id ?? i} ref={(el) => (slidesRef.current[i] = el)} className={'kjlhs-slide ' + (i === index ? 'kjlhs-slide--active' : '')}>
              <img className="kjlhs-bg" src={s.image_url} alt="" aria-hidden="true" />
              <img className="kjlhs-fg" src={s.image_url} alt={s.name} loading={i === 0 ? 'eager' : 'lazy'} />
            </div>
          ))}
          <div className="kjlhs-overlay" />
          <div className="kjlhs-tint" />
          <span className="kjlhs-corner kjlhs-corner--tl" />
          <span className="kjlhs-corner kjlhs-corner--tr" />
          <span className="kjlhs-corner kjlhs-corner--bl" />
          <span className="kjlhs-corner kjlhs-corner--br" />
          <div className="kjlhs-badge"><span className="kjlhs-badge-dot" /> Collection 2026</div>
          <div className="kjlhs-rotating">
            {ROTATING_TEXT.map((text, i) => (
              <span key={i} ref={(el) => (rotatingItemsRef.current[i] = el)} className="kjlhs-rotating-item">{text}</span>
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
                <button key={i} aria-label={'Show slide ' + (i + 1)} onClick={() => goTo(i)} className={'kjlhs-bar ' + (i === index ? 'kjlhs-bar--active' : '')} />
              ))}
            </div>
          </div>
          <div className="kjlhs-progress"><div ref={progressRef} className="kjlhs-progress-fill" /></div>
        </div>
        <div ref={marqueeRef} className="kjlhs-marquee">
          <div className="kjlhs-marquee-track">
            <span className="kjlhs-marquee-item">SINCE 1986 · FORTY YEARS OF CRAFT · HAND-FINISHED · FIRENZE · ITALY · BESPOKE · LIFETIME WARRANTY ·</span>
          </div>
        </div>
        <div className="kjlhs-swatches">
          <span className="kjlhs-swatches-label">Upholstery</span>
          <div className="kjlhs-swatch-row">
            {FABRICS.map((s) => (
              <button key={s.name} className={'kjlhs-swatch ' + (fabric.name === s.name ? 'kjlhs-swatch--active' : '')} style={{ background: s.color }} title={s.name} onClick={(e) => changeFabric(e, s)} />
            ))}
          </div>
          <span className="kjlhs-fabric-name">{fabric.name}</span>
        </div>
      </div>
    </>
  );
}