/* Paper and ink (15 Dec 2026). Three small things, none of which the copy waits for:
   1. water under the cursor: slow rings on the paper wherever the pointer moves (or a finger taps);
   2. ink in points: seas, the great wave, a river and a sun on canvas.pp-ink[data-ink], and the five stage drawings;
   3. sections rise as they come into view (with a timer behind it, so nothing stays hidden if the observer never fires). */
(function () {
'use strict';
if (!document.body.classList.contains('pp')) return;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fit(cv) {
  const r = cv.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(w * DPR) || cv.height !== Math.round(h * DPR)) { cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); }
  const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); return { x, w, h };
}

/* ---------- 1. water under the cursor ---------- */
if (!STILL) {
  const cv = document.createElement('canvas'); cv.id = 'pp-water'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  let W = 0, H = 0, x = null, rips = [], run = false, lx = -999, ly = -999, lt = 0;
  const size = () => { const f = fit(cv); x = f.x; W = f.w; H = f.h; };
  size(); addEventListener('resize', size, { passive: true });
  const LIFE = 2.1;
  function frame(now) {
    const t = now / 1000; x.clearRect(0, 0, W, H); rips = rips.filter(r => t - r.t0 < LIFE);
    for (const r of rips) {
      const p = (t - r.t0) / LIFE, e = ease(p);
      for (let k = 0; k < 3; k++) {            // three rings, each a beat behind the last
        const q = e - k * .16; if (q <= 0) continue;
        const rad = r.s * (10 + q * 92), a = (1 - p) * (1 - p) * (k === 0 ? .34 : k === 1 ? .2 : .11);
        x.beginPath(); x.ellipse(r.x, r.y, rad, rad * .64, 0, 0, Math.PI * 2);
        x.strokeStyle = 'rgba(30,64,128,' + (a * .8).toFixed(3) + ')'; x.lineWidth = 1.5 - q * .8; x.stroke();
      }
      const g = x.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.s * 46);  // a faint wash where the drop fell
      g.addColorStop(0, 'rgba(46,116,172,' + ((1 - p) * .1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(46,116,172,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(r.x, r.y, r.s * 46, r.s * 30, 0, 0, Math.PI * 2); x.fill();
    }
    if (rips.length) requestAnimationFrame(frame); else { run = false; x.clearRect(0, 0, W, H); }
  }
  const drop = (px, py, s) => { rips.push({ x: px, y: py, t0: performance.now() / 1000, s }); if (rips.length > 14) rips.shift(); if (!run) { run = true; requestAnimationFrame(frame); } };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const now = performance.now(), d = Math.hypot(e.clientX - lx, e.clientY - ly);
    if (d > 46 && now - lt > 110) { drop(e.clientX, e.clientY, .75 + Math.min(d, 260) / 520); lx = e.clientX; ly = e.clientY; lt = now; }
  }, { passive: true });
  addEventListener('pointerdown', e => drop(e.clientX, e.clientY, 1.25), { passive: true });
}

/* ---------- 2. ink in points: the home page's wave, carried through the site ----------
   canvas.pp-ink[data-ink]: sea (open water), wave (the mark's great wave over the sea), river (water running to you),
   sun (a gold sun on the horizon), still (the dark sea that closes each page). Points only, no lines, no fills. */
const C = { ink: [10, 15, 26], prus: [30, 64, 128], ocean: [46, 116, 172], crest: [63, 174, 222], blue: [143, 220, 248], foam: [244, 237, 223], gold: [184, 147, 63] };
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PHONE = () => innerWidth < 900;
const seaH = (x, z, t) => Math.sin(x * .17 + t * .5) * .95 + Math.sin(z * .23 - t * .62 + x * .05) * 1.05 + Math.sin((x + z) * .41 + t * .85) * .38 + Math.sin((x - z * 1.3) * .83 - t * 1.2) * .17;
const AL = 8, pal = cols => cols.map(c => Array.from({ length: AL }, (_, a) => rgba(c, (a + .6) / AL)));
const LIGHT = pal([C.ocean, C.ocean, C.prus, C.prus, C.prus]), DARK = pal([C.prus, C.ocean, C.crest, C.blue, C.foam]), SUN = pal([C.gold]);
// points are gathered by colour and strength, then drawn in one pass each
function bins(P) { const B = P.map(r => r.map(() => [])); return { put: (c, a, x, y, r) => { if (a > .03) B[c][clamp(Math.floor(a * AL), 0, AL - 1)].push(x, y, r); }, draw: x => B.forEach((row, c) => row.forEach((L, a) => { if (!L.length) return; x.fillStyle = P[c][a]; for (let i = 0; i < L.length; i += 3) x.fillRect(L[i] - L[i + 2], L[i + 1] - L[i + 2], L[i + 2] * 2, L[i + 2] * 2); })) }; }
let waveImg = null; const waiting = [];
if (window.__WAVE__ && document.querySelector('.pp-ink[data-ink=wave]')) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), W = 600, H = Math.round(600 * im.height / im.width); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H); waveImg = { d: x.getImageData(0, 0, W, H).data, w: W, h: H }; waiting.forEach(f => f()); }; im.src = window.__WAVE__; }

const arts = $$('canvas.pp-ink[data-ink]').map((cv, k) => {
  const kind = cv.dataset.ink, R = rng(41 + k * 7), dark = kind === 'still', ph = PHONE();
  const N = ph ? 6500 : kind === 'river' ? 15000 : dark ? 20000 : 24000, P = new Float32Array(N * 3);
  // the sea is spread evenly over the picture, so it reads as a surface: where a point sits across and down the view, not in the world
  for (let i = 0; i < N; i++) { P[i * 3] = R() - .5; P[i * 3 + 1] = kind === 'river' ? 7 + Math.pow(R(), 1.2) * 165 : Math.pow(R(), 1.25); P[i * 3 + 2] = R(); }
  const A = { cv, kind, dark, P, N, on: false, rip: [], lr: 0, W: null, t0: -1 };
  const sec = cv.closest('section'), nx = sec && sec.nextElementSibling;
  A.soft = !dark && !(nx && /pp-dark|pp-close/.test(nx.className));   // open water runs out into the paper, unless the night section meets it
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!STILL && sec) sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || T - A.lr < .26) return; const [x, y] = at(e); if (y < -20) return; A.rip.push({ x, y, t0: T }); A.lr = T; }, { passive: true });
  if (kind === 'wave') waiting.push(() => { buildWave(A); paint(A, T); });
  return A;
});
function buildWave(A) {
  if (!waveImg) return; const { w, h } = fit(A.cv), iw = waveImg.w, ih = waveImg.h, d = waveImg.d, ph = PHONE();
  const sc = Math.min(h * .98 / ih, w * (ph ? 1.15 : .62) / iw), ox = w - iw * sc * (ph ? .8 : .86), oy = h * .99 - ih * sc;
  const R = rng(7), n = ph ? 6500 : 17000, P = new Float32Array(n * 6); let k = 0, g = 0;
  while (k < n && g++ < n * 40) {
    const u = R(), v = R(), o = (Math.floor(v * ih) * iw + Math.floor(u * iw)) * 4, r = d[o] / 255, gg = d[o + 1] / 255, b = d[o + 2] / 255, lum = .3 * r + .55 * gg + .15 * b;
    if (lum < .09 || R() > (lum > .7 ? .62 : Math.min(1, Math.pow(lum * 2.1, 1.4)))) continue;
    const X = ox + u * iw * sc; if (X > w + 4) continue; const i = k * 6, cr = lum > .7;
    P[i] = X; P[i + 1] = oy + v * ih * sc; P[i + 2] = (cr ? .6 + R() * .4 : .34 + R() * .45) * (1 - sstep(.9, 1, v) * .6); P[i + 3] = cr ? 1 : 0; P[i + 4] = R() * 6.283; P[i + 5] = v; k++;
  }
  A.W = { P, n: k };
}
function paint(A, t) {
  const { x, w, h } = fit(A.cv), ph = PHONE(); x.clearRect(0, 0, w, h); if (w < 20 || h < 20) return;
  const nowS = performance.now() / 1000; if (A.t0 < 0) A.t0 = nowS; const inn = STILL ? 1 : ease((nowS - A.t0) / 1.5);   // the water gathers as it comes into view
  x.globalCompositeOperation = A.dark ? 'lighter' : 'source-over';
  const kf = ph ? .62 : 1, B = bins(A.dark ? DARK : LIGHT), f = (ph ? 1.5 : .95) * w, camY = 6.2, kind = A.kind, hz = kind === 'sun' ? h * .42 : kind === 'wave' ? h * .5 : kind === 'river' ? h * .04 : A.dark ? h * .5 : h * .06;
  A.rip = A.rip.filter(r => t - r.t0 < 1.7);
  const push = (X, Y) => { let dy = 0; for (const r of A.rip) { const age = t - r.t0, ddx = X - r.x, ddy = (Y - r.y) * 1.9, e = Math.sqrt(ddx * ddx + ddy * ddy) - age * 230; if (e > -42 && e < 42) dy += Math.exp(-e * e / 260) * (1 - age / 1.7) * 11; } return dy; };
  if (kind === 'sun') {   // a sun of gold points, half out of the water
    const S = bins(SUN), rad = Math.min(h * .4, w * .2), cx = w / 2, cy = hz + (ph ? 8 : 20) + (1 - inn) * rad * .7, R = rng(5), n = ph ? 1500 : 4200;
    for (let i = 0; i < n; i++) { const a = -Math.PI * R(), q = Math.sqrt(R()), px = cx + Math.cos(a) * q * rad, py = cy + Math.sin(a) * q * rad; S.put(0, (.42 + .58 * q) * inn * (.82 + .18 * Math.sin(t * 1.4 + i)), px, py, ph ? .8 : 1); }
    S.draw(x);
  }
  for (let i = 0; i < A.N; i++) {
    const u = A.P[i * 3], rnd = A.P[i * 3 + 2]; let dz = A.P[i * 3 + 1], X, y, a, sx;
    if (kind === 'river') {   // a band of water that bends on its way to you
      dz = 7 + ((A.P[i * 3 + 1] - 7 - t * 5.2) % 165 + 165) % 165; X = Math.sin(dz * .055) * (6 + dz * .23) + u * (16 + dz * .1) * (1 + .12 * Math.sin(rnd * 40)); y = seaH(X, dz, t) * .5; a = (1 - Math.pow(Math.abs(u) * 2, 4)) * (1 - sstep(95, 168, dz));
    } else {
      dz = f * camY * kf / ((h - hz) * (.05 + dz * 1.12)); X = u * 1.12 * w * dz / f; const zz = 30 - dz; y = seaH(X, zz, t) * 1.35;
      const lit = clamp((y - seaH(X + .9, zz + 1.6, t) * 1.35) * .9 + y * .2 + .42, 0, 1);   // the face of a swell takes more ink than its back
      a = (.1 + .9 * lit * lit) * (1 - sstep(110, 240, dz) * .55); if (kind === 'wave') a *= .6;
    }
    sx = w / 2 + f * X / dz; let sy = hz + f * (camY - y) / dz * kf;
    if (sx < -4 || sx > w + 4 || sy > h + 4) continue; if (A.rip.length) sy -= push(sx, sy);
    a *= inn > rnd * .8 ? Math.min(1, (inn - rnd * .8) * 5) : 0;
    { const top = kind === 'river' ? 0 : hz - h * .05, fr = h * (kind === 'sun' ? .14 : .34); a *= sstep(0, fr, sy - top); if (A.soft) a *= 1 - sstep(h * .68, h * .99, sy); }
    const c = clamp(Math.floor((y + 2.4) / 4.8 * 5), 0, 4);
    B.put(c, a, sx, sy, ph ? clamp(22 / dz, .5, .95) : clamp(40 / dz, .55, 1.15));
  }
  if (A.W) { const P = A.W.P, rad = ph ? .85 : 1.05; for (let k = 0; k < A.W.n; k++) { const i = k * 6, bx = P[i], by = P[i + 1], cr = P[i + 3], phs = P[i + 4], v = P[i + 5], amp = STILL ? 0 : (cr ? 3.2 : 2.1) * (1.15 - v * .6);
    const X = bx + Math.cos(t * .7 - by * .02 + phs * .25) * amp * .7 + (1 - inn) * (60 + phs * 30), Y = by + Math.sin(t * .9 - bx * .016 + v * 2.2) * amp + (1 - inn) * 50 - push(bx, by);
    B.put(cr ? 3 : 1, P[i + 2] * inn * (cr && !STILL ? .78 + .22 * Math.sin(t * 2.3 + phs) : 1), X, Y, rad); } }
  B.draw(x); x.globalCompositeOperation = 'source-over';
}
let T = 0, last = 0, raf = 0, skip = false;
function loop(now) { raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; T += dt; skip = !skip; if (!(PHONE() && skip)) arts.forEach(A => { if (A.on) paint(A, T); }); if (arts.some(A => A.on)) raf = requestAnimationFrame(loop); else last = 0; }
const go = () => { if (!raf && !STILL) raf = requestAnimationFrame(loop); };
if (arts.length) {
  if (STILL || !('IntersectionObserver' in window)) arts.forEach(A => paint(A, 0));
  else { const io = new IntersectionObserver(es => { es.forEach(e => { arts.find(A => A.cv === e.target).on = e.isIntersecting; }); go(); }, { rootMargin: '60px 0px' }); arts.forEach(A => io.observe(A.cv)); }
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => arts.forEach(A => { if (A.kind === 'wave') buildWave(A); paint(A, T); }), 140); }, { passive: true });
  // a still frame if animation never starts (a hidden tab, a print)
  setTimeout(() => arts.forEach(A => { if (A.t0 === -1 || document.hidden) { A.t0 = -0.5 + performance.now() / 1000 - 9; paint(A, T); } }), 2600);
}

/* the five stages: small point drawings that gather from loose dots */
const GL = {
  who(w, h, R, p) { const cx = w * .5, cy = h * .5, rad = h * .25; for (let i = 0; i < 420; i++) { const a = R() * 6.283, d = Math.pow(R(), .6) * h * .47, x = cx + Math.cos(a) * d * 1.5, y = cy + Math.sin(a) * d; const inn = Math.hypot(x - cx - 8, y - cy) < rad; p(x, y, inn ? C.prus : C.ocean, inn ? .9 : .3, 1); } for (let i = 0; i < 84; i++) { const a = i / 84 * 6.283; p(cx + 8 + Math.cos(a) * rad * 1.14, cy + Math.sin(a) * rad * 1.14, C.ink, .9, .8); } },
  map(w, h, R, p) { const c = 13, r = 7, gw = Math.min(w * .9, h * 1.7), x0 = (w - gw) / 2; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const k = R(); p(x0 + (i + .5) / c * gw, h * .06 + (j + .5) / r * h * .88, k > .62 ? C.prus : C.ocean, k > .62 ? .95 : .3, k > .62 ? 1.9 : 1); } },
  why(w, h, R, p) { const gw = Math.min(w * .9, h * 1.7), x0 = (w - gw) / 2; for (let i = 0; i <= 64; i++) p(x0 + i / 64 * gw, h * .72, C.ocean, .55, .8); for (let i = 0; i <= 12; i++) for (let j = 0; j < (i % 4 ? 3 : 6); j++) p(x0 + i / 12 * gw, h * .72 - j * 3, C.ocean, .6, .8); const gx = x0 + 8 / 12 * gw; for (let j = 0; j < 17; j++) p(gx, h * .72 - j * 3.1, C.prus, .9, .9); p(gx, h * .72 - 17 * 3.1 - 5, C.gold, 1, 5); },
  mail(w, h, R, p) { const gw = Math.min(w * .84, h * 1.6), x0 = (w - gw) / 2, x1 = x0 + gw; [-.34, 0, .34].forEach(o => { for (let i = 0; i <= 58; i++) { const q = i / 58; p(x0 + gw * q, h * .5 + o * h * (1 - q * q), C.prus, .25 + q * .7, .95); } }); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; p(x1 + Math.cos(a) * 9, h * .5 + Math.sin(a) * 9, C.ink, .9, .8); } p(x1, h * .5, C.ink, 1, 2.6); },
  cal(w, h, R, p) { const gw = Math.min(w * .86, h * 1.6), x0 = (w - gw) / 2, gh = h * .86, y0 = h * .07, cw = gw / 5, ch = gh / 4; for (let c = 0; c <= 5; c++) for (let i = 0; i <= 26; i++) p(x0 + c * cw, y0 + i / 26 * gh, C.ocean, .38, .7); for (let r = 0; r <= 4; r++) for (let i = 0; i <= 44; i++) p(x0 + i / 44 * gw, y0 + r * ch, C.ocean, .38, .7); [[1, 0], [3, 1], [0, 2], [2, 2], [4, 3]].forEach(([c, r]) => { for (let i = 0; i < 30; i++) p(x0 + c * cw + cw * (.2 + R() * .6), y0 + r * ch + ch * (.2 + R() * .6), C.prus, .95, 1); }); },
};
$$('canvas.pp-gl[data-g]').forEach((cv, k) => {
  let pts = null, t0 = 0, done = false, begun = false;
  const make = (w, h) => { pts = []; GL[cv.dataset.g](w, h, rng(11 + k), (x, y, c, a, r) => pts.push([x, y, c, a, r])); };
  const draw = p => { const { x, w, h } = fit(cv); x.clearRect(0, 0, w, h); if (!pts) make(w, h); const R = rng(90 + k); for (const q of pts) { const d = R() * .35, e = ease((p - d) / .65), ox = (R() - .5) * w * .9, oy = (R() - .5) * h * 1.2; x.fillStyle = rgba(q[2], q[3] * e); const X = q[0] + ox * (1 - e), Y = q[1] + oy * (1 - e); x.fillRect(X - q[4], Y - q[4], q[4] * 2, q[4] * 2); } };
  const step = now => { if (!t0) t0 = now; const p = clamp((now - t0 - k * 130) / 1700, 0, 1); draw(p); if (p < 1) requestAnimationFrame(step); else done = true; };
  const start = () => { if (begun) return; begun = true; if (STILL) { draw(1); done = true; } else requestAnimationFrame(step); };
  if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { start(); io.disconnect(); } }), { threshold: .4 }).observe(cv); else start();
  setTimeout(() => { if (document.hidden && !done) { begun = true; draw(1); done = true; } }, 2600);
  addEventListener('resize', () => { pts = null; if (done) draw(1); }, { passive: true });
});

/* the statement: each word takes its ink as you read down to it. Without scripts it is simply in full ink. */
if (!STILL) $$('.pp-say p').forEach(p => {
  const ws = p.textContent.trim().split(/\s+/); p.textContent = ''; const sp = ws.map((w, i) => { const s = document.createElement('span'); s.textContent = w; p.append(s, i < ws.length - 1 ? ' ' : ''); return s; });
  const run = () => { const r = p.getBoundingClientRect(), vh = innerHeight, q = clamp((vh * .86 - r.top) / (vh * .42 + r.height * .5), 0, 1) * (sp.length + 6); sp.forEach((s, i) => { s.style.opacity = (.26 + .74 * clamp(q - i, 0, 5) / 5).toFixed(2); }); };
  run(); addEventListener('scroll', run, { passive: true }); addEventListener('resize', run, { passive: true });
});

/* the menu: bare on the page, a hairline once you leave the top */
{ const set = () => document.body.classList.toggle('pp-off', scrollY > 12); set(); addEventListener('scroll', set, { passive: true }); }

/* ---------- 3. sections rise into view ---------- */
if (!STILL && 'IntersectionObserver' in window) {
  const els = [];
  $$('.pp-main .pp-wrap').forEach(w => [...w.children].forEach((c, i) => { c.classList.add('pp-rise'); c.style.setProperty('--i', Math.min(i, 6)); els.push(c); }));
  $$('.pp-items li, .pp-flow li, .pp-time li, .pp-nums li').forEach(li => { const i = [...li.parentNode.children].filter(n => n.tagName === 'LI').indexOf(li); li.classList.add('pp-rise'); li.style.setProperty('--i', i + 1); els.push(li); });
  document.documentElement.classList.add('pp-js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: .01 });
  els.forEach(e => io.observe(e));
  $$('.pp-hero .pp-rise').forEach(e => e.classList.add('in'));
  // never leave copy hidden: if the observer has not fired (a hidden tab, a print), show everything
  setTimeout(() => els.forEach(e => { const r = e.getBoundingClientRect(); if (r.top < innerHeight * 1.2) e.classList.add('in'); }), 1400);
  setTimeout(() => { if (document.hidden) els.forEach(e => e.classList.add('in')); }, 2600);
  document.addEventListener('visibilitychange', () => { if (document.hidden) els.forEach(e => e.classList.add('in')); });
}
})();
