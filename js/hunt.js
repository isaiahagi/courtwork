// Courtwork VR — Easter Egg Hunt.
// Seven hidden eggs, each worth Hooper Coins, getting harder as you go.
// Progress lives in localStorage. Claims are posted to a Discord webhook.

// Claims go to a Cloudflare Pages Function (functions/api/claim.js), which holds the
// Discord webhook as a secret. Nothing sensitive is in this file.
const CLAIM_ENDPOINT = '/api/claim';

const MIN_CLAIM = 1000;      // Hooper Coins needed before a claim can be sent
const STORAGE_KEY = 'cw_egg_hunt_v1';

const EGGS = [
  { id: 1, coins: 100,  level: 'Easy',   hint: 'Hiding in plain sight on the first screen. Something orange is bouncing.' },
  { id: 2, coins: 150,  level: 'Easy',   hint: 'Everything legal lives at the very bottom of the page. Read the fine print.' },
  { id: 3, coins: 250,  level: 'Medium', hint: 'The logo in the top-left is holding something back. Don’t tap it, hold it.' },
  { id: 4, coins: 400,  level: 'Medium', hint: 'One founder only does things sometimes. Triple-tap their words.' },
  { id: 5, coins: 700,  level: 'Hard',   hint: 'Two community managers, but a seat is still open. Look where nobody is sitting.' },
  { id: 6, coins: 1000, level: 'Hard',   hint: 'The star of the first screen is a basketball. Treat it like one.' },
  { id: 7, coins: 1400, level: 'Expert', hint: 'The most famous cheat code in gaming. On a phone, swipe it.' },
];
const TOTAL_COINS = EGGS.reduce((n, e) => n + e.coins, 0);
const fmt = (n) => n.toLocaleString('en-US');

// ── State ───────────────────────────────────────────────────
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { found: s.found || {}, submitted: s.submitted || null };
  } catch { return { found: {}, submitted: null }; }
}
let state = load();
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage blocked */ } };

const foundIds = () => EGGS.filter((e) => state.found[e.id]).map((e) => e.id);
const coinsEarned = () => EGGS.reduce((n, e) => n + (state.found[e.id] ? e.coins : 0), 0);
const allFound = () => foundIds().length === EGGS.length;

// ── UI scaffold ─────────────────────────────────────────────
const ICON_BALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const root = document.createElement('div');
root.className = 'hunt';
root.innerHTML = `
  <div class="toasts" id="toasts" aria-live="polite"></div>

  <button class="hunt-fab" id="huntFab" type="button" aria-haspopup="dialog" aria-controls="huntPanel">
    ${ICON_BALL}<span>Egg hunt</span><b id="huntCount">0/${EGGS.length}</b>
  </button>

  <section class="hunt-panel" id="huntPanel" role="dialog" aria-modal="false" aria-labelledby="huntTitle" hidden data-lenis-prevent>
    <header class="hp-head">
      <div>
        <h2 id="huntTitle">Easter Egg Hunt</h2>
        <p>Find ${EGGS.length} hidden eggs. Earn up to ${fmt(TOTAL_COINS)} Hooper Coins, and a free Green FX when it comes out.</p>
      </div>
      <button class="hp-close" id="huntClose" type="button" aria-label="Close">${ICON_CLOSE}</button>
    </header>

    <div class="hp-stats">
      <div class="hp-coins"><strong id="huntCoins">0</strong><span>of ${fmt(TOTAL_COINS)} Hooper Coins</span></div>
      <div class="hp-bar" aria-hidden="true"><i id="huntBar"></i></div>
    </div>

    <div class="hp-fx" id="huntFx"></div>

    <ol class="hp-list" id="huntList"></ol>

    <div class="hp-claim" id="huntClaim"></div>
  </section>`;
document.body.appendChild(root);

const $ = (id) => document.getElementById(id);
const fab = $('huntFab'), panel = $('huntPanel');

function openPanel() { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('open')); fab.setAttribute('aria-expanded', 'true'); $('huntClose').focus({ preventScroll: true }); }
function closePanel() { panel.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 260); }
fab.addEventListener('click', () => (panel.classList.contains('open') ? closePanel() : openPanel()));
$('huntClose').addEventListener('click', () => { closePanel(); fab.focus({ preventScroll: true }); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) closePanel(); });

// ── Toasts ──────────────────────────────────────────────────
function toast({ title, text, action, onAction, ms = 6000, tone = '' }) {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.innerHTML = `<span class="toast-ico">${ICON_BALL}</span><div><strong></strong><p></p></div>`;
  el.querySelector('strong').textContent = title;
  const p = el.querySelector('p');
  if (text) p.textContent = text; else p.remove();
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = action;
    b.addEventListener('click', () => { onAction && onAction(); dismiss(); });
    el.appendChild(b);
  }
  const dismiss = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); };
  const box = $('toasts');
  while (box.children.length >= 3) box.firstElementChild.remove();   // keep the stack short
  box.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  if (ms) setTimeout(dismiss, ms);
}

function burst(x, y) {
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i');
    s.className = 'spark';
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4, d = 40 + Math.random() * 46;
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}

// ── Rendering ───────────────────────────────────────────────
function render() {
  const n = foundIds().length, coins = coinsEarned();
  $('huntCount').textContent = `${n}/${EGGS.length}`;
  fab.classList.toggle('done', allFound());
  $('huntCoins').textContent = fmt(coins);
  $('huntBar').style.width = `${(coins / TOTAL_COINS) * 100}%`;

  $('huntFx').className = `hp-fx${allFound() ? ' on' : ''}`;
  $('huntFx').innerHTML = allFound()
    ? `<span class="fx-dot"></span><div><strong>Green FX unlocked</strong><p>You found every egg. You get a free Green FX when it comes out.</p></div>`
    : `<span class="fx-dot">${ICON_LOCK}</span><div><strong>Green FX</strong><p>Find all ${EGGS.length} eggs to get it free when it comes out.</p></div>`;

  const list = $('huntList');
  list.innerHTML = '';
  EGGS.forEach((e, i) => {
    const li = document.createElement('li');
    const found = !!state.found[e.id];
    const unlocked = i === 0 || !!state.found[EGGS[i - 1].id] || found;
    li.className = found ? 'found' : unlocked ? 'open' : 'locked';
    const mark = found ? ICON_CHECK : unlocked ? String(e.id) : ICON_LOCK;
    const body = found ? `Found` : unlocked ? e.hint : `Locked. Find egg ${e.id - 1} to reveal this hint.`;
    li.innerHTML = `<span class="hp-mark">${mark}</span>
      <div><div class="hp-row"><strong>Egg ${e.id}</strong><em>${e.level}</em></div><p></p></div>
      <b class="hp-val">+${fmt(e.coins)}</b>`;
    li.querySelector('p').textContent = body;
    list.appendChild(li);
  });

  renderClaim();
}

function renderClaim() {
  const box = $('huntClaim'), coins = coinsEarned();
  if (state.submitted) {
    box.innerHTML = `<div class="hp-done"><strong>Claim sent</strong><p>We got your Meta Quest and Discord usernames for ${fmt(state.submitted.coins)} Hooper Coins${state.submitted.all ? ' and the Green FX' : ''}. Only one claim per person.</p></div>`;
    return;
  }
  if (coins < MIN_CLAIM) {
    box.innerHTML = `<p class="hp-note">Reach ${fmt(MIN_CLAIM)} Hooper Coins to unlock claiming. You have ${fmt(coins)}.</p>`;
    return;
  }
  if (!box.querySelector('form')) {
    box.innerHTML = `
      <p class="hp-note">${allFound() ? 'Every egg found. ' : 'You can only claim once, so find as many eggs as you can first. '}Claims are reviewed by the team.</p>
      <button class="btn btn-meta hp-claimbtn" id="claimOpen" type="button"><span>Claim ${fmt(coins)} Hooper Coins</span></button>
      <form class="hp-form" id="claimForm" novalidate hidden>
        <label>Meta Quest username
          <input name="quest" autocomplete="off" maxlength="40" required placeholder="Your Meta Quest username">
        </label>
        <label>Discord username
          <input name="discord" autocomplete="off" maxlength="37" required placeholder="e.g. courtwork">
        </label>
        <input class="hp-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="hp-error" id="claimError" role="alert"></p>
        <button class="btn btn-meta" id="claimSend" type="submit"><span>Send claim</span></button>
      </form>`;
    $('claimOpen').addEventListener('click', () => {
      $('claimForm').hidden = false; $('claimOpen').hidden = true;
      $('claimForm').elements.quest.focus({ preventScroll: true });
    });
    $('claimForm').addEventListener('submit', submitClaim);
  } else {
    const b = box.querySelector('#claimOpen span'); if (b) b.textContent = `Claim ${fmt(coins)} Hooper Coins`;
  }
}

// ── Claim → Discord webhook ─────────────────────────────────
const clean = (s) => s.replace(/[\u0000-\u001f`]/g, '').trim();
let lastTry = 0;

async function submitClaim(ev) {
  ev.preventDefault();
  const f = ev.currentTarget, err = $('claimError'), btn = $('claimSend');
  err.textContent = '';
  if (f.elements.website.value) return;                       // honeypot
  if (Date.now() - lastTry < 4000) { err.textContent = 'Slow down a second and try again.'; return; }

  const quest = clean(f.elements.quest.value);
  const discord = clean(f.elements.discord.value).replace(/^@/, '');
  if (quest.length < 2 || quest.length > 40) { err.textContent = 'Enter your Meta Quest username (2 to 40 characters).'; return; }
  if (!/^[\w.#]{2,37}$/.test(discord)) { err.textContent = 'Enter your Discord username, like courtwork or courtwork#1234.'; return; }

  const coins = coinsEarned(), all = allFound();

  lastTry = Date.now();
  btn.disabled = true; btn.classList.add('busy'); btn.querySelector('span').textContent = 'Sending…';
  try {
    const res = await fetch(CLAIM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quest, discord, found: state.found, website: f.elements.website.value }),
    });
    if (res.status === 429) throw new Error('Too many claims right now. Try again in a minute.');
    if (res.status === 404 || res.status === 503) throw new Error('Claims aren’t open yet. Please try again soon.');
    if (!res.ok) {
      let msg = 'Could not send your claim. Please try again.';
      try { const body = await res.json(); if (body.error) msg = body.error; } catch { /* keep default */ }
      throw new Error(msg);
    }
    state.submitted = { coins, all, at: Date.now() };
    save();
    toast({ title: 'Claim sent', text: 'Thanks! We got your usernames.', tone: 'good' });
    render();
  } catch (e) {
    err.textContent = e instanceof TypeError ? 'Network problem. Check your connection and try again.' : e.message;
    btn.disabled = false; btn.classList.remove('busy'); btn.querySelector('span').textContent = 'Send claim';
  }
}

// ── Finding eggs ────────────────────────────────────────────
function found(id, x, y) {
  if (state.found[id]) return;
  const egg = EGGS.find((e) => e.id === id);
  state.found[id] = Date.now();
  save();
  burst(x ?? innerWidth / 2, y ?? innerHeight / 2);
  const n = foundIds().length;
  if (allFound()) {
    toast({ title: 'Every egg found!', text: `+${fmt(egg.coins)} Hooper Coins and a free Green FX when it comes out.`, action: 'Claim', onAction: openPanel, tone: 'good', ms: 9000 });
  } else {
    toast({ title: `Egg found! +${fmt(egg.coins)} Hooper Coins`, text: `${n} of ${EGGS.length} found. Next hint unlocked.`, action: 'View', onAction: openPanel });
  }
  document.querySelectorAll(`[data-egg="${id}"]`).forEach((el) => el.classList.add('is-found'));
  render();
}
const at = (e) => { const r = e.currentTarget.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// 1, 2, 5: plain clicks on marked elements
document.querySelectorAll('[data-egg]').forEach((el) => {
  const id = Number(el.dataset.egg);
  if (state.found[id]) el.classList.add('is-found');
  el.addEventListener('click', (e) => found(id, ...at(e)));
});

// 3: hold the nav logo
(() => {
  const brand = document.querySelector('.brand');
  if (!brand) return;
  let timer = 0, fired = false;
  const stop = () => { clearTimeout(timer); brand.classList.remove('holding'); };
  brand.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    fired = false; brand.classList.add('holding');
    timer = setTimeout(() => {
      fired = true; brand.classList.remove('holding');
      const r = brand.getBoundingClientRect();
      found(3, r.left + 20, r.top + r.height / 2);
    }, 1800);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => brand.addEventListener(t, stop));
  brand.addEventListener('click', (e) => { if (fired) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } }, true);
  brand.addEventListener('contextmenu', (e) => e.preventDefault());
})();

// 4: triple-tap the bio
document.querySelectorAll('[data-triple-egg]').forEach((el) => {
  const id = Number(el.dataset.tripleEgg);
  let n = 0, last = 0;
  el.addEventListener('click', (e) => {
    const now = Date.now();
    n = now - last < 700 ? n + 1 : 1; last = now;
    if (n >= 3) { n = 0; found(id, e.clientX, e.clientY); }
  });
});

// 6: dribble the hero logo (seven bounces)
(() => {
  const logo = document.querySelector('.hero-logo');
  if (!logo) return;
  logo.style.cursor = 'pointer';
  let n = 0, last = 0;
  logo.addEventListener('click', (e) => {
    const now = Date.now();
    n = now - last < 1400 ? n + 1 : 1; last = now;
    logo.classList.remove('dribble'); void logo.offsetWidth; logo.classList.add('dribble');
    if (n >= 7) { n = 0; found(6, e.clientX, e.clientY); }
  });
})();

// 7: Konami code (keyboard) or the same directions as swipes (touch)
(() => {
  const keys = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let ki = 0;
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const k = e.key.toLowerCase();
    ki = k === keys[ki] ? ki + 1 : k === keys[0] ? 1 : 0;
    if (ki === keys.length) { ki = 0; found(7); }
  });
  const dirs = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right'];
  const seq = [];
  let sx = 0, sy = 0;
  addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    seq.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    if (seq.length > dirs.length) seq.shift();
    if (seq.length === dirs.length && seq.every((d, i) => d === dirs[i])) { seq.length = 0; found(7); }
  }, { passive: true });
})();

// ── Entry notification ──────────────────────────────────────
render();
setTimeout(() => toast({ title: 'Easter Egg Hunt is Live!', text: 'Find hidden eggs, earn Hooper Coins.', action: 'Start', onAction: openPanel, ms: 7000 }), 1200);

// Handy for the team: window.__eggHunt.reset() clears local progress while testing.
window.__eggHunt = { reset() { state = { found: {}, submitted: null }; save(); location.reload(); } };
