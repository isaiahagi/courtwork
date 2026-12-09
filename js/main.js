// Courtwork VR — page behaviour: smooth scroll, reveals, nav, static court backdrop.

import { initCourt } from './court.js';

// One place to point every "Get the game" button at the real Meta Store page.
const STORE_URL = 'https://www.meta.com/experiences/';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

document.querySelectorAll('[data-store]').forEach((a) => { a.href = STORE_URL; });

// ── Smooth scrolling ────────────────────────────────────────
let lenis = null;
if (!reduceMotion && typeof window.Lenis === 'function') {
  lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

document.querySelectorAll('a[data-scroll]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });
});

// ── Nav + court dimming ─────────────────────────────────────
const nav = document.getElementById('nav');
const shade = document.getElementById('shade');
function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 32);
  shade.style.setProperty('--dim', Math.min(1, y / (innerHeight * 0.7)).toFixed(3));
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// ── Reveal on scroll ────────────────────────────────────────
const items = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add('in'));
}

// ── Court backdrop ──────────────────────────────────────────
const court = initCourt({ canvas: document.getElementById('court') });
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
if (!court) root.classList.add('ready', 'no-webgl');
