import Lenis from 'lenis';

// Single scroll engine for the whole site (Lenis).
// GSAP ScrollSmoother is intentionally NOT used so two engines never run together.
let lenis = null;
let rafId = 0;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

export function initSmoothScroll() {
  if (lenis) return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  lenis = new Lenis({
    duration: 1.15,
    easing: easeOutCubic,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.2,
  });

  const raf = (time) => {
    lenis.raf(time);
    rafId = requestAnimationFrame(raf);
  };
  rafId = requestAnimationFrame(raf);
  return lenis;
}

export function destroySmoothScroll() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  if (lenis) {
    lenis.destroy();
    lenis = null;
  }
}

/** Scroll to an element id (or 0 / 'top'). Works with or without Lenis. */
export function scrollToSection(id, { immediate = false } = {}) {
  const el = id === 'hero' || id === 'top' ? null : document.getElementById(id);
  const y = el ? el.getBoundingClientRect().top + window.scrollY : 0;

  if (lenis) {
    lenis.scrollTo(y, {
      immediate,
      duration: 1.5,
      easing: easeOutExpo,
      force: true,
    });
  } else {
    window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  }
}
