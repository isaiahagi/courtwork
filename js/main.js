// Courtwork VR — page behaviour: smooth scroll, nav state, reveals.

// One place to point every "Get the game" button at the Meta Store page.
const STORE_URL = 'https://www.meta.com/en-gb/experiences/courtwork-vr/1432852949919646/';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// ── Nav state ───────────────────────────────────────────────
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 32);
addEventListener('scroll', onScroll, { passive: true });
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
