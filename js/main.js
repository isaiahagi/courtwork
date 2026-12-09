// Courtwork VR — page behaviour: buttery smooth scroll, nav state, reveals, parallax.

// One place to point every "Get the game" button at the Meta Store page.
const STORE_URL = 'https://www.meta.com/en-gb/experiences/courtwork-vr/1432852949919646/';

// Note: smooth scrolling and animation are intentionally always on.
const reduceMotion = false;

document.querySelectorAll('[data-store]').forEach((a) => { a.href = STORE_URL; });

const nav = document.getElementById('nav');
const logoWrap = document.getElementById('logoWrap');
const heroEl = document.getElementById('top');

// Everything that reacts to scroll position runs through here, so it is driven
// by the smoothed value and never fights the scroll.
function onScroll(y) {
  nav.classList.toggle('scrolled', y > 32);
  if (logoWrap && !reduceMotion && y < innerHeight * 1.4) {
    const p = Math.min(1, y / heroEl.offsetHeight);
    logoWrap.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) rotate(${(p * -14).toFixed(2)}deg) scale(${(1 - p * 0.12).toFixed(3)})`;
  }
}

// ── Smooth scrolling (Lenis) ────────────────────────────────
// Duration-based easing with an exponential tail gives the long, silky glide.
let lenis = null;
if (!reduceMotion && typeof window.Lenis === 'function') {
  lenis = new window.Lenis({
    duration: 1.35,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.6,
    autoRaf: true,
  });
  lenis.on('scroll', ({ scroll }) => onScroll(scroll));
} else {
  addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
}
onScroll(window.scrollY);

document.querySelectorAll('a[data-scroll]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.7, easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)) });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });
});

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
