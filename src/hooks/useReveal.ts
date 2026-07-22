import { useEffect } from 'react';

export function useReveal(theme?: string) {
  useEffect(() => {
    let io: IntersectionObserver | null = null;

    // Small timeout to let the DOM settle after dynamic content renders.
    // We intentionally do NOT reset already-visible elements when theme changes —
    // resetting .visible on theme toggle was the cause of the "double-click" flicker.
    const timer = setTimeout(() => {
      const els = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');

      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target as HTMLElement;
              const delay = Number(el.dataset.delay || 0);
              setTimeout(() => {
                el.classList.add('visible');
              }, delay);
              io?.unobserve(el);
            }
          });
        },
        { threshold: 0.08 }
      );

      els.forEach((el) => {
        // If already visible (e.g. theme toggled while in viewport), keep it visible.
        if (el.classList.contains('visible')) return;

        const rect = el.getBoundingClientRect();
        // Already in or above the viewport — make visible immediately
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('visible');
        } else {
          // Below viewport — observe for scroll-in animation
          io?.observe(el);
        }
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      if (io) {
        io.disconnect();
      }
    };
  }, [theme]);
}
