// Courtwork VR — static 3D court backdrop.
// One still composition: a lit court, a hoop and a ball. It only re-renders on
// resize and on a very small pointer parallax, so it costs almost nothing.

import * as THREE from 'three';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// metres
const COURT_W = 15, COURT_L = 28, FLOOR_W = 19, FLOOR_L = 32;
const HOOP = new THREE.Vector3(0, 3.05, -12.425);
const RIM_R = 0.2286, BALL_R = 0.12;

const CAMERA = { pos: [-0.3, 1.0, -2.7], look: [-0.9, 1.35, -8.8], fov: 46, shift: 0.16 };
const BALL_AT = [0.0, BALL_R, -6.9];

// ── Textures ────────────────────────────────────────────────

function drawCourt(canvas, S) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
  const rnd = mulberry32(7);

  ctx.fillStyle = '#17131f';
  ctx.fillRect(0, 0, W, H);

  const x0 = cx - (COURT_W / 2) * S, y0 = cy - (COURT_L / 2) * S;
  const cw = COURT_W * S, ch = COURT_L * S;
  const plank = 0.2 * S;

  for (let x = x0; x < x0 + cw - 1; x += plank) {
    const v = rnd();
    ctx.fillStyle = `hsl(${28 + v * 5}, ${48 + v * 8}%, ${44 + v * 8}%)`;
    ctx.fillRect(x, y0, plank + 1, ch);
    let y = y0 - rnd() * 2 * S;
    while (y < y0 + ch) {
      ctx.fillStyle = 'rgba(40,18,6,.30)';
      ctx.fillRect(x, y, plank, 1.2);
      y += (1.4 + rnd() * 2.2) * S;
    }
  }
  ctx.fillStyle = 'rgba(40,18,6,.34)';
  for (let x = x0; x < x0 + cw; x += plank) ctx.fillRect(x, y0, 1.3, ch);
  ctx.lineWidth = 1;
  for (let n = 0; n < 2400; n++) {
    const gx = x0 + rnd() * cw, gy = y0 + rnd() * ch, len = (0.3 + rnd() * 1.6) * S;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(60,28,8,.10)' : 'rgba(255,225,170,.08)';
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (rnd() - 0.5) * 2, gy + len); ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(S, S);
  ctx.lineJoin = 'round';

  const line = (build, dash = []) => {
    ctx.setLineDash(dash);
    ctx.beginPath(); build();
    ctx.lineWidth = 0.055; ctx.strokeStyle = '#f1eee6'; ctx.stroke();
    ctx.setLineDash([]);
  };

  const end = () => {
    ctx.fillStyle = '#262048';
    ctx.fillRect(-2.45, -14, 4.9, 5.8);
    ctx.beginPath(); ctx.arc(0, -8.2, 1.8, Math.PI, TAU); ctx.fill();
    line(() => ctx.rect(-2.45, -14, 4.9, 5.8));
    line(() => ctx.arc(0, -8.2, 1.8, 0, Math.PI));
    line(() => ctx.arc(0, -8.2, 1.8, Math.PI, TAU), [0.24, 0.24]);
    line(() => ctx.arc(0, -12.425, 1.25, 0, Math.PI));
    const dz = Math.sqrt(6.75 ** 2 - 6.6 ** 2), th = Math.asin(dz / 6.75);
    line(() => {
      ctx.moveTo(-6.6, -14);
      ctx.lineTo(-6.6, -12.425 + dz);
      ctx.arc(0, -12.425, 6.75, Math.PI - th, th, true);
      ctx.lineTo(6.6, -14);
    });
  };
  end();
  ctx.save(); ctx.rotate(Math.PI); end(); ctx.restore();

  line(() => { ctx.moveTo(-7.5, 0); ctx.lineTo(7.5, 0); });
  line(() => ctx.arc(0, 0, 1.8, 0, TAU));
  line(() => ctx.rect(-7.5, -14, 15, 28));
  ctx.restore();
}

function makeBallTextures() {
  const rnd = mulberry32(21);
  const c = makeCanvas(1024, 512), g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, '#e98a26'); base.addColorStop(0.55, '#d9560f'); base.addColorStop(1, '#8a2f4a');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  for (let n = 0; n < 200; n++) {
    const x = rnd() * 1024, y = rnd() * 512, r = 20 + rnd() * 70;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rnd() > 0.5 ? 'rgba(255,170,60,.12)' : 'rgba(110,40,140,.10)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;

  const b = makeCanvas(1024, 512), bg = b.getContext('2d');
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 6) {
    for (let x = 0; x < 1024; x += 6) {
      const ox = ((y / 6) % 2) * 3 + (rnd() - 0.5), oy = rnd() - 0.5;
      const rg = bg.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, 3.1);
      rg.addColorStop(0, '#fff'); rg.addColorStop(1, '#303030');
      bg.fillStyle = rg; bg.beginPath(); bg.arc(x + ox, y + oy, 3.1, 0, TAU); bg.fill();
    }
  }
  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

function makeWallTexture() {
  const c = makeCanvas(8, 256), g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#07060b'); grad.addColorStop(0.6, '#121019'); grad.addColorStop(1, '#1f1a30');
  g.fillStyle = grad; g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Scene pieces ────────────────────────────────────────────

class CircleCurve extends THREE.Curve {
  constructor(n, d, r) {
    super();
    this.n = n.clone().normalize();
    this.c = this.n.clone().multiplyScalar(d);
    this.rho = Math.sqrt(r * r - d * d);
    const helper = Math.abs(this.n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    this.u = new THREE.Vector3().crossVectors(this.n, helper).normalize();
    this.v = new THREE.Vector3().crossVectors(this.n, this.u).normalize();
  }
  getPoint(t, target = new THREE.Vector3()) {
    const a = t * TAU;
    return target.copy(this.c).addScaledVector(this.u, Math.cos(a) * this.rho).addScaledVector(this.v, Math.sin(a) * this.rho);
  }
}

function buildBall() {
  const group = new THREE.Group();
  const { map, bump } = makeBallTextures();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 64, 40),
    new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 0.6 })
  );
  body.castShadow = true;
  group.add(body);
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x0a0612, roughness: 0.7 });
  const R = BALL_R * 1.004;
  for (const s of [
    new CircleCurve(new THREE.Vector3(0, 1, 0), 0, R),
    new CircleCurve(new THREE.Vector3(1, 0, 0), 0, R),
    new CircleCurve(new THREE.Vector3(0, 0, 1), 0.056, R),
    new CircleCurve(new THREE.Vector3(0, 0, 1), -0.056, R),
  ]) group.add(new THREE.Mesh(new THREE.TubeGeometry(s, 120, 0.0042, 8, true), seamMat));
  return group;
}

function buildHoop() {
  const g = new THREE.Group();
  const stand = new THREE.MeshStandardMaterial({ color: 0x1b1626, roughness: 0.55, metalness: 0.4 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x262048, roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5, emissive: 0x401800 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.5 });

  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(0.26, 3.9, 0.26), stand, 0, 1.95, -14.9);
  add(new THREE.BoxGeometry(0.85, 2.0, 0.85), pad, 0, 1.0, -14.9);
  add(new THREE.BoxGeometry(0.87, 0.14, 0.87), trim, 0, 1.55, -14.9);
  add(new THREE.BoxGeometry(0.16, 0.16, 2.1), stand, 0, 3.3, -13.85);

  const bz = -12.83;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.83, 1.07, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false })
  );
  glass.position.set(0, 3.435, bz); g.add(glass);
  const frame = (w, h, x, y, mat = white, t = 0.05) => add(new THREE.BoxGeometry(w, h, t), mat, x, y, bz + 0.012);
  const ft = 0.05;
  frame(1.83, ft, 0, 3.435 + 0.535 - ft / 2); frame(1.83, ft, 0, 3.435 - 0.535 + ft / 2);
  frame(ft, 1.07, -0.915 + ft / 2, 3.435); frame(ft, 1.07, 0.915 - ft / 2, 3.435);
  const sw = 0.59, sh = 0.45, sy = 3.05 + 0.15 + sh / 2 - 0.02, st = 0.03;
  frame(sw, st, 0, sy + sh / 2, trim, st); frame(sw, st, 0, sy - sh / 2, trim, st);
  frame(st, sh, -sw / 2, sy, trim, st); frame(st, sh, sw / 2, sy, trim, st);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(RIM_R, 0.0125, 14, 64),
    new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.35, metalness: 0.5, emissive: 0x501a00 })
  );
  rim.rotation.x = Math.PI / 2; rim.position.copy(HOOP); rim.castShadow = true; g.add(rim);
  add(new THREE.BoxGeometry(0.18, 0.04, 0.17), stand, 0, HOOP.y, bz + 0.1);

  // net
  const STR = 16, LV = 6, DROP = 0.42, pts = [], idx = [];
  for (let k = 0; k < LV; k++) {
    const t = k / (LV - 1), r = lerp(RIM_R * 0.985, 0.125, Math.pow(t, 0.8));
    for (let i = 0; i < STR; i++) {
      const a = ((i + (k % 2) * 0.5) / STR) * TAU;
      pts.push(HOOP.x + Math.cos(a) * r, HOOP.y - t * DROP, HOOP.z + Math.sin(a) * r);
    }
  }
  const at = (k, i) => k * STR + ((i + STR) % STR);
  for (let k = 0; k < LV - 1; k++) for (let i = 0; i < STR; i++) {
    idx.push(at(k, i), at(k + 1, i), at(k, i), at(k + 1, k % 2 ? i + 1 : i - 1));
  }
  const ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  ng.setIndex(idx);
  g.add(new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: 0xf1eee6, transparent: true, opacity: 0.8 })));
  return g;
}

function buildArena() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x15111f, roughness: 0.9 });
  const lipMat = new THREE.MeshBasicMaterial({ color: 0x2c2260 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const h = 0.55 * (i + 1), x = side * (9.9 + i * 1.15);
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, h, 34), dark);
      step.position.set(x, h / 2, -2); step.receiveShadow = true; g.add(step);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 34), lipMat);
      lip.position.set(x - side * 0.55, h + 0.004, -2); g.add(lip);
    }
  }
  const wallMat = new THREE.MeshBasicMaterial({ map: makeWallTexture(), fog: true });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(70, 28), wallMat);
  back.position.set(0, 14, -19); g.add(back);
  const front = back.clone(); front.position.set(0, 14, 18); front.rotation.y = Math.PI; g.add(front);
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(64, 28), wallMat);
    w.position.set(side * 21, 14, -2); w.rotation.y = -side * Math.PI / 2; g.add(w);
  }
  return g;
}

function buildBeam(color, height, radius, alpha) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uH: { value: height }, uA: { value: alpha } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying float vY; uniform float uH;
      void main(){
        vY = 0.5 - position.y / uH;
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying float vY; uniform vec3 uColor; uniform float uA;
      void main(){
        float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);
        float a = uA * f * pow(1.0 - vY, 1.4) * smoothstep(0.0, 0.08, vY);
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  return new THREE.Mesh(new THREE.ConeGeometry(radius, height, 40, 1, true), mat);
}

// ── Entry ───────────────────────────────────────────────────

export function initCourt({ canvas }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 720;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('[court] WebGL unavailable, using CSS background.', err);
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07060b);
  scene.fog = new THREE.Fog(0x07060b, 22, 58);
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 140);

  const S = 80;
  const floorCanvas = makeCanvas(FLOOR_W * S, FLOOR_L * S);
  drawCourt(floorCanvas, S);
  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_W, FLOOR_L),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.34 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor, buildArena(), buildHoop());

  const ball = buildBall();
  ball.position.set(...BALL_AT);
  ball.rotation.set(0.4, 0.7, 0.2);
  scene.add(ball);

  scene.add(new THREE.HemisphereLight(0x8c83c9, 0x24161c, 0.55));

  const key = new THREE.SpotLight(0xfff0dc, 850, 40, 0.62, 0.7, 2);
  key.position.set(0.5, 13, -9.5); key.target.position.set(0, 0, -9.5);
  key.castShadow = true; key.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const fill = new THREE.SpotLight(0xe8e4ff, 600, 40, 0.6, 0.7, 2);
  fill.position.set(-0.5, 13, -2); fill.target.position.set(0, 0, -3);
  fill.castShadow = true; fill.shadow.mapSize.set(1024, 1024);
  fill.shadow.bias = -0.0004; fill.shadow.normalBias = 0.03;
  const violet = new THREE.PointLight(0x6a4cff, 70, 30, 2); violet.position.set(-7.5, 3.2, -6);
  const orange = new THREE.PointLight(0xff7a1a, 55, 30, 2); orange.position.set(7.5, 3.2, -9);
  scene.add(key, key.target, fill, fill.target, violet, orange);

  const beamA = buildBeam(0xffe9c8, 13, 5.2, 0.09); beamA.position.set(0.5, 6.5, -9.5);
  const beamB = buildBeam(0xdcd6ff, 13, 5.2, 0.06); beamB.position.set(-0.5, 6.5, -2);
  scene.add(beamA, beamB);

  // ── render on demand ──
  let vw = 1, vh = 1, raf = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const look = new THREE.Vector3(...CAMERA.look);

  function render() {
    const px = small() ? 0 : Math.round(CAMERA.shift * vw);
    const py = small() ? Math.round(vh * 0.16) : 0;   // lift the scene above bottom-anchored copy on phones
    camera.fov = CAMERA.fov * (small() ? 1.15 : 1);
    camera.position.set(CAMERA.pos[0] + mouse.x * 0.22, CAMERA.pos[1] - mouse.y * 0.07, CAMERA.pos[2]);
    camera.lookAt(look);
    camera.setViewOffset(vw, vh, -px, py, vw, vh);
    renderer.render(scene, camera);
  }
  function tick() {
    raf = 0;
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    render();
    if (Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002) request();
  }
  function request() { if (!raf) raf = requestAnimationFrame(tick); }

  function resize() {
    vw = Math.max(1, innerWidth); vh = Math.max(1, innerHeight);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    request();
  }
  resize();
  addEventListener('resize', resize);

  if (!coarse && !reduce) {
    addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / vw) * 2 - 1;
      mouse.ty = (e.clientY / vh) * 2 - 1;
      request();
    }, { passive: true });
  }

  render();
  return { renderer };
}
