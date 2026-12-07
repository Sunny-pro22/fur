import { useEffect } from 'react';

/**
 * Lightweight, fail-safe editorial entrance reveal for below-the-fold sections.
 */
export function useReveal(depKey?: string) {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!elements.length) return;

    const belowFold: HTMLElement[] = [];
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.9) {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition = 'opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1), transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)';
        belowFold.push(el);
      } else {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }
    }

    if (!belowFold.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.style.opacity = '1';
          target.style.transform = 'translateY(0)';
          observer.unobserve(target);
        }
      },
      { threshold: 0.06 }
    );

    belowFold.forEach((el) => observer.observe(el));

    const safety = window.setTimeout(() => {
      belowFold.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      });
    }, 3500);

    return () => {
      window.clearTimeout(safety);
      observer.disconnect();
    };
  }, [depKey]);
}
