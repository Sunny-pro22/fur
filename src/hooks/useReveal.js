import { useEffect } from 'react';

/**
 * Fail-safe scroll reveal.
 * - Only hides elements clearly below the fold (never touches above-fold content)
 * - Uses CSS transitions (no GSAP dependency — cannot break)
 * - 6-second safety net force-shows anything still hidden
 */
export function useReveal() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('IntersectionObserver' in window)) return;

    const els = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!els.length) return;

    const below = [];
    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Only hide if clearly below the fold (below 85% of viewport)
      if (rect.top > window.innerHeight * 0.85) {
        el.style.opacity = '0';
        el.style.transform = 'translateY(42px)';
        el.style.transition = 'opacity 0.95s ease-out, transform 0.95s ease-out';
        el.style.willChange = 'opacity, transform';
        below.push(el);
      }
    });

    if (!below.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = parseFloat(el.dataset.revealDelay || '0') * 1000;
          setTimeout(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          }, delay);
          io.unobserve(el);
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px -40px 0px' }
    );

    below.forEach((el) => io.observe(el));

    // Safety net — if anything is still hidden after 6s, force it visible
    const safety = setTimeout(() => {
      below.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      });
    }, 6000);

    return () => {
      clearTimeout(safety);
      io.disconnect();
    };
  }, []);
}