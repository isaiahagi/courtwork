# Courtwork VR

Landing page for Courtwork VR, a comic-style basketball game on the Meta Store.

Static site, no build step. Three.js (static court backdrop) and Lenis (smooth scroll) are vendored in `vendor/`.

- Store link: change `STORE_URL` in `js/main.js` (one place, applies to every button).
- Run locally (ES modules need http): `python -m http.server 8123`, then open http://127.0.0.1:8123
- Deploy: GitHub Pages from the `main` branch root works as-is (`.nojekyll` included).
