/* Paper and ink (15 Dec 2026). Three small things, none of which the copy waits for:
   1. water under the cursor: slow rings on the paper wherever the pointer moves (or a finger taps);
   2. ink drawings: brushed strokes drawn bristle by bristle on canvas.pp-ink[data-ink] and inside .pp-flow;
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
        x.strokeStyle = 'rgba(30,64,128,' + a.toFixed(3) + ')'; x.lineWidth = 2 - q * 1.1; x.stroke();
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

/* ---------- 2. ink: a stroke is many bristles, some of them running dry ---------- */
// pts: [[x,y],...] in 0..1 of the canvas; a smooth curve through them
function curve(pts) {
  const P = pts, n = P.length - 1, at = i => P[clamp(i, 0, n)];
  return u => { const f = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), t2 = t * t, t3 = t2 * t;
    return [.5 * ((2 * b[0]) + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3),
            .5 * ((2 * b[1]) + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3)]; };
}
// draws the part of a stroke up to progress p. o: {pts, w (px at its widest), rgb, a, seed, taper:[in,out], dry}
function stroke(x, w, h, o, p) {
  const c = curve(o.pts), R = rng(o.seed || 1), B = Math.max(10, Math.round(o.w / 1.6)), N = Math.max(40, Math.round(Math.hypot(w, h) / 7));
  const end = clamp(p, 0, 1); if (end <= 0) return;
  const ti = (o.taper || [.08, .3])[0], to = (o.taper || [.08, .3])[1];
  for (let b = 0; b < B; b++) {
    const off = (b / (B - 1) - .5), dryAt = o.dry === 0 ? 2 : .35 + R() * .75, gap = R() * .9, jit = (R() - .5) * 1.2, alpha = o.a * (.45 + R() * .55);
    x.beginPath(); let pen = false;
    for (let i = 0; i <= N; i++) {
      const u = i / N; if (u > end) break;
      const q = c(u), q2 = c(Math.min(1, u + .002)), dx = q2[0] * w - q[0] * w, dy = q2[1] * h - q[1] * h, L = Math.hypot(dx, dy) || 1;
      const wid = o.w * Math.min(1, u / ti) * (u > 1 - to ? Math.max(.08, (1 - u) / to) : 1);
      const px = q[0] * w + (-dy / L) * off * wid + jit, py = q[1] * h + (dx / L) * off * wid + jit;
      // a bristle runs dry near the end of the stroke, and the outer bristles skip first
      const dryNow = u > dryAt && ((Math.sin(u * 90 + b * 7.3) + 1) / 2 < (u - dryAt) * 2.4 + Math.abs(off) * gap);
      if (dryNow) { pen = false; continue; }
      if (!pen) { x.moveTo(px, py); pen = true; } else x.lineTo(px, py);
    }
    x.strokeStyle = 'rgba(' + o.rgb + ',' + alpha.toFixed(3) + ')'; x.lineWidth = 1.5; x.lineCap = 'round'; x.stroke();
  }
}
const INK = '10,15,26', AI = '30,64,128', OCEAN = '46,116,172', KIN = '184,147,63';
// each drawing: strokes, each with the part of the timeline it is drawn in, and one gold dot
const DRAW = {
  // the wave: one sweep that rises and curls, a second line of water under it
  wave: () => ({ strokes: [
    { pts: [[-.04, .82], [.14, .8], [.34, .7], [.55, .46], [.74, .22], [.88, .2], [.94, .34], [.86, .44], [.78, .4]], w: 54, rgb: AI, a: .2, seed: 3, taper: [.05, .22], t: [0, .8] },
    { pts: [[-.04, .9], [.2, .9], [.46, .84], [.7, .86], [1.04, .8]], w: 20, rgb: OCEAN, a: .22, seed: 9, taper: [.1, .3], t: [.35, 1] },
    { pts: [[.06, .96], [.4, .95], [.8, .94]], w: 8, rgb: INK, a: .2, seed: 5, taper: [.2, .5], t: [.6, 1] }],
    dot: [.905, .155] }),
  // still water: three quiet lines, low on the page
  still: () => ({ strokes: [
    { pts: [[-.04, .8], [.25, .76], [.5, .82], [.78, .76], [1.04, .8]], w: 30, rgb: AI, a: .17, seed: 21, taper: [.1, .3], t: [0, .75] },
    { pts: [[.04, .89], [.3, .87], [.6, .91], [.96, .87]], w: 14, rgb: OCEAN, a: .2, seed: 4, taper: [.15, .4], t: [.25, .9] },
    { pts: [[.18, .96], [.5, .945], [.84, .96]], w: 7, rgb: INK, a: .18, seed: 8, taper: [.2, .5], t: [.5, 1] }],
    dot: [.8, .7] }),
  // the river: one line that bends its way down the page
  river: () => ({ strokes: [
    { pts: [[.9, -.04], [.72, .16], [.84, .36], [.62, .5], [.34, .56], [.2, .74], [.36, .92], [.3, 1.04]], w: 40, rgb: AI, a: .17, seed: 31, taper: [.06, .2], t: [0, 1] },
    { pts: [[.96, .06], [.82, .2], [.92, .34]], w: 9, rgb: OCEAN, a: .2, seed: 2, taper: [.2, .5], t: [.2, .7] }],
    dot: [.2, .74] }),
  // the circle: drawn in one breath, left open
  enso: () => ({ strokes: [
    { pts: (() => { const a = []; for (let i = 0; i <= 22; i++) { const th = -Math.PI * .62 + i / 22 * Math.PI * 1.86; a.push([.5 + Math.cos(th) * .19 * (1 + i * .004), .5 + Math.sin(th) * .36]); } return a; })(), w: 34, rgb: AI, a: .18, seed: 12, taper: [.04, .3], t: [0, 1] }],
    dot: [.5, .5], nodot: true }),
};
function inkCanvas(cv) {
  const make = DRAW[cv.dataset.ink]; if (!make) return; const d = make(); let t0 = 0, done = false;
  const paint = p => { const { x, w, h } = fit(cv); x.clearRect(0, 0, w, h);
    const k = Math.min(1.6, Math.max(.55, w / 1200));
    for (const s of d.strokes) stroke(x, w, h, Object.assign({}, s, { w: s.w * k }), (p - s.t[0]) / (s.t[1] - s.t[0]));
    if (!d.nodot && p > .9) { x.fillStyle = 'rgba(' + KIN + ',' + ((p - .9) * 9).toFixed(2) + ')'; const r = 5 * k; x.fillRect(d.dot[0] * w - r, d.dot[1] * h - r, r * 2, r * 2); } };
  const go = now => { if (!t0) t0 = now; const p = STILL ? 1 : ease((now - t0) / 1900); paint(p); if (p < 1) requestAnimationFrame(go); else done = true; };
  let started = false; const start = () => { if (started) return; started = true; STILL ? paint(1) : requestAnimationFrame(go); };
  if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { start(); io.disconnect(); } }), { threshold: .15 }).observe(cv); else start();
  setTimeout(() => { if (!started) { started = true; paint(1); done = true; } }, 3200);
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (done) paint(1); }, 180); }, { passive: true });
}
$$('canvas.pp-ink[data-ink]').forEach(inkCanvas);

// the flow: one brushed line through the numbered marks
$$('.pp-flow').forEach(ol => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); ol.prepend(cv); let t0 = 0, done = false, started = false;
  const paint = p => { const { x, w, h } = fit(cv); x.clearRect(0, 0, w, h); if (w < 600) return;
    stroke(x, w, h, { pts: [[.02, .36], [.2, .28], [.4, .4], [.6, .28], [.8, .4], [.98, .32]], w: 9, rgb: INK, a: .5, seed: 17, taper: [.03, .12], dry: 1 }, p); };
  const go = now => { if (!t0) t0 = now; const p = STILL ? 1 : ease((now - t0) / 1500); paint(p); if (p < 1) requestAnimationFrame(go); else done = true; };
  const start = () => { if (started) return; started = true; STILL ? paint(1) : requestAnimationFrame(go); };
  if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { start(); io.disconnect(); } }), { threshold: .3 }).observe(ol); else start();
  setTimeout(() => { if (!started) { started = true; paint(1); done = true; } }, 3200);
  addEventListener('resize', () => { if (done) paint(1); }, { passive: true });
});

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
