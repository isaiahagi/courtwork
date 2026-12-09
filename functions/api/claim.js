// Cloudflare Pages Function: POST /api/claim
// Receives an Easter Egg Hunt claim, re-checks it server-side, and forwards it
// to a Discord webhook. The webhook URL lives only in the Pages secret
// DISCORD_WEBHOOK_URL, so it never reaches the browser or the repo.

const EGGS = { 1: 100, 2: 150, 3: 250, 4: 400, 5: 700, 6: 1000, 7: 1400 };
const MIN_CLAIM = 1000;
const THROTTLE_SECONDS = 30;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f`]/g, '').trim();
const fmt = (n) => n.toLocaleString('en-US');

export async function onRequestPost({ request, env }) {
  if (!env.DISCORD_WEBHOOK_URL) return json({ error: 'Claims aren’t open yet. Please try again soon.' }, 503);

  // Only accept claims coming from this site.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Not allowed.' }, 403);

  let data;
  try { data = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  if (data.website) return json({ ok: true });                  // honeypot: pretend success

  const quest = clean(data.quest);
  const discord = clean(data.discord).replace(/^@/, '');
  if (quest.length < 2 || quest.length > 40) return json({ error: 'Enter your Meta Quest username (2 to 40 characters).' }, 400);
  if (!/^[\w.#]{2,37}$/.test(discord)) return json({ error: 'Enter your Discord username, like courtwork or courtwork#1234.' }, 400);

  // Recompute coins on the server from the egg ids; the client's number is never trusted.
  const now = Date.now();
  const found = [];
  for (const [k, v] of Object.entries(data.found && typeof data.found === 'object' ? data.found : {})) {
    const id = Number(k), ts = Number(v);
    if (EGGS[id] && Number.isFinite(ts) && ts > now - 1000 * 60 * 60 * 24 * 60 && ts <= now + 60000) found.push({ id, ts });
  }
  found.sort((a, b) => a.ts - b.ts);
  const coins = found.reduce((n, e) => n + EGGS[e.id], 0);
  const all = found.length === Object.keys(EGGS).length;
  if (coins < MIN_CLAIM) return json({ error: `You need at least ${fmt(MIN_CLAIM)} Hooper Coins to claim.` }, 400);

  // Light per-IP throttle (per Cloudflare location). Not a hard limit.
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (typeof caches !== 'undefined' && caches.default) {
    const key = new Request(`https://throttle.invalid/claim/${encodeURIComponent(ip)}`);
    if (await caches.default.match(key)) return json({ error: 'Too many claims right now. Try again in a minute.' }, 429);
    await caches.default.put(key, new Response('1', { headers: { 'Cache-Control': `max-age=${THROTTLE_SECONDS}` } }));
  }

  const first = found[0].ts;
  const log = found.map((e) => `Egg ${e.id} (+${EGGS[e.id]}) at +${Math.round((e.ts - first) / 1000)}s`).join('\n');

  const res = await fetch(env.DISCORD_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'Courtwork Egg Hunt',
      allowed_mentions: { parse: [] },
      embeds: [{
        title: 'Egg Hunt claim',
        color: all ? 0x22c55e : 0xff7a1a,
        fields: [
          { name: 'Meta Quest username', value: `\`${quest}\``, inline: true },
          { name: 'Discord username', value: `\`${discord}\``, inline: true },
          { name: 'Hooper Coins', value: fmt(coins), inline: true },
          { name: 'Eggs found', value: `${found.length}/${Object.keys(EGGS).length}`, inline: true },
          { name: 'Green FX', value: all ? 'Eligible (all eggs found)' : 'Not eligible', inline: true },
          { name: 'Egg log', value: '```\n' + log + '\n```' },
        ],
        timestamp: new Date().toISOString(),
        footer: { text: 'courtwork website' },
      }],
    }),
  });
  if (!res.ok) return json({ error: 'Could not send your claim. Please try again.' }, 502);
  return json({ ok: true });
}

export const onRequest = () => json({ error: 'Method not allowed.' }, 405);
