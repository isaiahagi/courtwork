# Courtwork VR

Landing page for Courtwork VR, a comic-style basketball game on the Meta Store.

Static site, no build step. Lenis (smooth scroll) is vendored in `vendor/`.

- Store link: change `STORE_URL` in `js/main.js` (one place, applies to every button).
- Run locally (the page loads an ES module, so it needs http): `python -m http.server 8123`, then open http://127.0.0.1:8123
- Deploy: GitHub Pages from the `main` branch root works as-is (`.nojekyll` included).

## Easter egg hunt

`js/hunt.js` holds the hunt: 7 hidden eggs worth 4,000 Hooper Coins in total, a Green FX for finding all of them, and a claim form.

- Progress is stored in the visitor's browser (`localStorage`), so it is not verified. Claims are re-checked server-side (coins are recomputed from the egg ids) and include an egg log with timestamps to help you review them.
- Claims are posted to `/api/claim`, a Cloudflare Pages Function in `functions/api/claim.js`. It forwards them to a Discord webhook, which is stored as a Pages **secret** and is never in the page or this repo.
- To turn claims on: Cloudflare dashboard, Workers & Pages, the `courtwork` project, Settings, Variables and Secrets, add a secret named `DISCORD_WEBHOOK_URL` (Production, and Preview if you test there), then redeploy. Until it is set, the form tells visitors claims aren't open yet.
- Local testing: `python -m http.server` serves the page but not the function. Use `npx wrangler pages dev .` with `DISCORD_WEBHOOK_URL=...` in a `.dev.vars` file (do not commit it).
- To reset your own progress while testing, run `__eggHunt.reset()` in the browser console.
