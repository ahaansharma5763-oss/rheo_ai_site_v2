/* Home page, light first (Ahaan, 11 Dec 2026: "Yes to all" on the redesign).
   Three point drawings, no WebGL: the still wave in the light hero, the moving sea in the two dark bands,
   and the process drawing. On light grounds the points are Prussian and Ocean with normal blending
   (additive points vanish on light); on the dark bands they add up, as the ocean does elsewhere on the site.
   Text never waits for any of this: every drawing sits behind or beside copy that is already on the page. */
(function () {
'use strict';
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE = () => innerWidth < 900;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const C = { prus: [30, 64, 128], ocean: [46, 116, 172], crest: [63, 174, 222], blue: [143, 220, 248], foam: [244, 237, 223], gold: [184, 147, 63] };
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fit(cv) {
  const r = cv.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(w * DPR) || cv.height !== Math.round(h * DPR)) { cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); }
  const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); return { x, w, h };
}
const dot = (x, px, py, r) => x.fillRect(px - r, py - r, r * 2, r * 2);

/* ---------- 1. the still wave in the hero: the site's wave, redrawn in points ---------- */
const waveCv = document.getElementById('hl-wave');
let waveImg = null, WV = null;   // WV: the sampled points, rebuilt on resize
const ptrW = { x: -999, y: -999, sx: -999, sy: -999, on: false }, ripples = [];
function buildWave() {
  WV = null; if (!waveCv || !waveImg) return;
  const { w, h } = fit(waveCv); if (w < 20 || h < 20) return;
  const iw = waveImg.w, ih = waveImg.h, d = waveImg.d;
  // phones: the whole crest, anchored right. Wider screens: the crest starts just inside the canvas and the tail runs off the right edge
  const ph = PHONE(), sc = ph ? Math.min(w / (iw * .78), h / ih) : Math.min(h * .74 / ih, w / (iw * .55));
  const ox = ph ? w - iw * sc : w * .04 - iw * sc * .24, oy = h - ih * sc - (ph ? 0 : h * .08);
  const R = rng(7), n = Math.min(ph ? 8000 : 18000, Math.round(w * h / (ph ? 7 : 11)));
  const P = new Float32Array(n * 6); let k = 0, guard = 0;   // x, y, alpha, kind (1 crest, 0 body), phase, height in the picture
  while (k < n && guard++ < n * 40) {
    const u = R(), v = R(), px = Math.floor(u * iw), py = Math.floor(v * ih), o = (py * iw + px) * 4;
    const r = d[o] / 255, g = d[o + 1] / 255, b = d[o + 2] / 255, lum = .3 * r + .55 * g + .15 * b;
    if (lum < .09) continue;
    if (R() > (lum > .7 ? .62 : Math.min(1, Math.pow(lum * 2.1, 1.4)))) continue;
    const X = ox + u * iw * sc, Y = oy + v * ih * sc; if (X < 0 || X > w) continue;
    const edge = ph ? 1 : sstep(0, w * .14, X);   // fades out before the text column
    const crest = lum > .7, i = k * 6;
    P[i] = X; P[i + 1] = Y; P[i + 2] = (crest ? .55 + R() * .4 : .35 + R() * .45 * (1 - b * .4)) * edge; P[i + 3] = crest ? 1 : 0; P[i + 4] = R() * 6.283; P[i + 5] = (Y - oy) / (ih * sc);
    k++;
  }
  WV = { P, n: k, w, h, sc };
}
/* the wave moves: a slow swell along it, the crest shimmers, and it ripples where the pointer goes */
const WST = [[], []]; for (let a = 0; a < 8; a++) { WST[0][a] = rgba(C.ocean, (a + .5) / 8); WST[1][a] = rgba(C.prus, (a + .5) / 8); }
function drawWave(t) {
  if (!WV) return;
  const { x, w, h } = fit(waveCv); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
  const P = WV.P, ph = PHONE(), rad = ph ? .9 : 1.05, B = []; for (let i = 0; i < 16; i++) B.push([]);
  ptrW.sx += (ptrW.x - ptrW.sx) * .18; ptrW.sy += (ptrW.y - ptrW.sy) * .18;
  for (let q = ripples.length - 1; q >= 0; q--) if (t - ripples[q].t0 > 1.6) ripples.splice(q, 1);
  const lens = ptrW.on ? (ph ? 60 : 90) : 0, sw = STILL ? 0 : 1;
  for (let k = 0; k < WV.n; k++) {
    const i = k * 6, bx = P[i], by = P[i + 1], crest = P[i + 3], phs = P[i + 4], v = P[i + 5];
    const amp = (crest ? 3.4 : 2.2) * (1.15 - v * .6) * sw;
    let X = bx + Math.cos(t * .7 - by * .02 + phs * .25) * amp * .7, Y = by + Math.sin(t * .9 - bx * .016 + v * 2.2) * amp;
    if (lens) { const dx = X - ptrW.sx, dy = Y - ptrW.sy, dd = Math.hypot(dx, dy); if (dd < lens && dd > .01) { const f = (1 - dd / lens); X += dx / dd * f * f * 16; Y += dy / dd * f * f * 16; } }
    for (const r of ripples) { const age = t - r.t0, dx = X - r.x, dy = Y - r.y, dd = Math.hypot(dx, dy) || 1, e = dd - age * 240; if (e > -40 && e < 40) { const f = Math.exp(-e * e / 220) * (1 - age / 1.6) * 9; X += dx / dd * f; Y += dy / dd * f; } }
    let a = P[i + 2]; if (crest && sw) a *= .74 + .26 * Math.sin(t * 2.3 + phs);
    B[crest * 8 + clamp(Math.floor(a * 8), 0, 7)].push(X, Y);
  }
  for (let c = 0; c < 2; c++) for (let a = 0; a < 8; a++) { const L = B[c * 8 + a]; if (!L.length) continue; x.fillStyle = WST[c][a]; const r = c ? rad * 1.05 : rad; for (let i = 0; i < L.length; i += 2) dot(x, L[i], L[i + 1], r); }
}
const hero = { on: true };
if (waveCv) {
  const sec = waveCv.closest('section') || waveCv.parentElement;
  const at = e => { const r = waveCv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let lastRip = 0;
  sec.addEventListener('pointermove', e => { if (STILL) return; const [px, py] = at(e); if (e.pointerType === 'mouse') { if (ptrW.x < -900) { ptrW.sx = px; ptrW.sy = py; } ptrW.x = px; ptrW.y = py; ptrW.on = true; } const now = T; if (now - lastRip > .32 && e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) { ripples.push({ x: px, y: py, t0: now }); lastRip = now; } }, { passive: true });
  sec.addEventListener('pointerleave', () => { ptrW.on = false; ptrW.x = ptrW.y = -999; }, { passive: true });
  sec.addEventListener('pointerdown', e => { if (STILL || e.target.closest('a,button')) return; const [px, py] = at(e); ripples.push({ x: px, y: py, t0: T }); go(); }, { passive: true });
}
if (waveCv && window.__WAVE__) {
  const im = new Image();
  im.onload = () => { const c = document.createElement('canvas'), W = 600, H = Math.round(600 * im.height / im.width); c.width = W; c.height = H; const cx = c.getContext('2d'); cx.drawImage(im, 0, 0, W, H); waveImg = { d: cx.getImageData(0, 0, W, H).data, w: W, h: H }; buildWave(); drawWave(T); go(); };
  im.src = window.__WAVE__;
}

/* ---------- 2. the moving sea in the dark bands ---------- */
const seaH = (x, z, t) => Math.sin(x * .17 + t * .5) * .95 + Math.sin(z * .23 - t * .62 + x * .05) * 1.05 + Math.sin((x + z) * .41 + t * .85) * .38 + Math.sin((x - z * 1.3) * .83 - t * 1.2) * .17;
const RAMP = [C.prus, C.ocean, C.crest, C.blue, C.foam];
const STY = []; for (let c = 0; c < 5; c++) { STY[c] = []; for (let a = 0; a < 6; a++) STY[c][a] = rgba(RAMP[c], .14 + a * .16); }
const seas = $$('.hl-sea').map((cv, k) => {
  // points spread over what the camera sees: the further away, the wider the strip of sea
  const R = rng(31 + k), N = PHONE() ? 4200 : 13000, P = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const dz = 8 + Math.pow(R(), 1.5) * 170; P[i * 2] = (R() - .5) * dz * 1.9; P[i * 2 + 1] = 30 - dz; }
  return { cv, P, N, on: false, k };
});
function drawSea(s, t) {
  const { x, w, h } = fit(s.cv); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
  const phone = PHONE(), hz = phone ? .1 : .36, f = (phone ? 1.15 : .95) * w, camY = 6.2, camZ = 30, cy = h * hz;
  const B = []; for (let i = 0; i < 30; i++) B.push([]);
  for (let i = 0; i < s.N; i++) {
    const X = s.P[i * 2], Z = s.P[i * 2 + 1], dz = camZ - Z; if (dz < 4) continue;
    const y = seaH(X, Z, t) * 1.15, sx = w * (phone ? .5 : .66) + f * X / dz, sy = cy + f * (camY - y) / dz;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    let a = 1 - sstep(60, 178, dz); if (!phone) a *= sstep(w * .5, w * .7, sx);   // the left column stays clear for text
    if (a < .04) continue;
    const c = clamp(Math.floor((y + 2.4) / 4.8 * 5), 0, 4), ai = clamp(Math.floor(a * 6), 0, 5);
    B[c * 6 + ai].push(sx, sy, phone ? clamp(26 / dz, .45, 1.15) : clamp(42 / dz, .5, 1.9));
  }
  for (let c = 0; c < 5; c++) for (let a = 0; a < 6; a++) { const L = B[c * 6 + a]; if (!L.length) continue; x.fillStyle = STY[c][a]; for (let i = 0; i < L.length; i += 3) dot(x, L[i], L[i + 1], L[i + 2]); }
  x.globalCompositeOperation = 'source-over';
}
let T = 0, last = 0, raf = 0, skip = false;
function loop(now) {
  raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
  if (PHONE()) { skip = !skip; if (skip) { raf = requestAnimationFrame(loop); return; } }   // phones: about 30 frames a second
  T += dt * (PHONE() ? 2 : 1);
  let any = false; seas.forEach(s => { if (s.on) { drawSea(s, T); any = true; } });
  if (hero.on && WV) { drawWave(T); any = true; }
  if (any) raf = requestAnimationFrame(loop); else last = 0;
}
const go = () => { if (!raf && !STILL) raf = requestAnimationFrame(loop); };
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.target === waveCv) { hero.on = e.isIntersecting; return; } const s = seas.find(q => q.cv === e.target); if (s) s.on = e.isIntersecting; }); go(); }, { rootMargin: '80px 0px' });
  seas.forEach(s => io.observe(s.cv)); if (waveCv) io.observe(waveCv);
} else seas.forEach(s => { s.on = true; });
seas.forEach(s => drawSea(s, 0));   // a still frame first, so the band is never empty
go();

/* ---------- 3. the process drawing: your market, the reasons, the emails, the calls ---------- */
const flowCv = document.getElementById('hl-flow');
function drawFlow() {
  if (!flowCv) return;
  const { x, w, h } = fit(flowCv); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
  const R = rng(11), zw = w / 4, mid = h * .5, rr = PHONE() ? .9 : 1.1;
  // 1: the whole market, and the buyers you describe ringed inside it
  const c1 = [zw * .5, mid], rad = Math.min(zw * .26, h * .3);
  for (let i = 0; i < 520; i++) { const a = R() * 6.283, d = Math.pow(R(), .6) * Math.min(zw * .46, h * .46); const px = c1[0] + Math.cos(a) * d * 1.35, py = c1[1] + Math.sin(a) * d * .9; const inside = Math.hypot(px - c1[0] - rad * .2, py - c1[1]) < rad * .55; x.fillStyle = rgba(inside ? C.prus : C.ocean, inside ? .8 : .28); dot(x, px, py, rr); }
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; x.fillStyle = rgba(C.prus, .85); dot(x, c1[0] + rad * .2 + Math.cos(a) * rad * .62, c1[1] + Math.sin(a) * rad * .62, rr * .9); }
  // 2: companies in a field; the ten with a dated reason picked out (this section's one gold)
  const g0 = zw * 1.12, gw = zw * .76, cols = 12, rows = 7, TEN = [3, 9, 14, 22, 31, 40, 47, 58, 66, 77];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = r * cols + c, px = g0 + (c + .5) / cols * gw, py = mid - h * .36 + (r + .5) / rows * h * .72; if (TEN.includes(k)) { x.fillStyle = rgba(C.gold, 1); dot(x, px, py, rr * 2.3); } else { x.fillStyle = rgba(C.ocean, .32); dot(x, px, py, rr); } }
  // 3: three short emails, each a line of points, to the one person who signs
  const e0 = zw * 2.1, e1 = zw * 2.82, ty = mid;
  [-.28, 0, .28].forEach((o, j) => { const y0 = mid + o * h; for (let i = 0; i <= 60; i++) { const q = i / 60, px = e0 + (e1 - e0) * q, py = y0 + (ty - y0) * q * q; x.fillStyle = rgba(C.ocean, .35 + q * .5); dot(x, px, py, rr); } });
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; x.fillStyle = rgba(C.prus, .9); dot(x, e1 + Math.cos(a) * 7, ty + Math.sin(a) * 7, rr * .9); }
  x.fillStyle = rgba(C.prus, 1); dot(x, e1, ty, rr * 2.2);
  // 4: your week, with the calls in it
  const k0 = zw * 3.1, kw = zw * .8, kh = h * .62, ky = mid - kh / 2, cw = kw / 5, ch = kh / 4, FILL = [[1, 0], [3, 1], [0, 2], [2, 2], [4, 3]];
  for (let c = 0; c <= 5; c++) for (let i = 0; i <= 30; i++) { x.fillStyle = rgba(C.ocean, .3); dot(x, k0 + c * cw, ky + i / 30 * kh, rr * .8); }
  for (let r = 0; r <= 4; r++) for (let i = 0; i <= 40; i++) { x.fillStyle = rgba(C.ocean, .3); dot(x, k0 + i / 40 * kw, ky + r * ch, rr * .8); }
  FILL.forEach(([c, r]) => { for (let i = 0; i < 26; i++) { x.fillStyle = rgba(C.prus, .9); dot(x, k0 + c * cw + cw * (.22 + R() * .56), ky + r * ch + ch * (.22 + R() * .56), rr); } });
  // the flow between them
  for (let i = 0; i < 3; i++) { const a0 = zw * (i + 1) - zw * .1, a1 = zw * (i + 1) + zw * .1; for (let q = 0; q <= 8; q++) { x.fillStyle = rgba(C.prus, .55); dot(x, a0 + (a1 - a0) * q / 8, mid, rr * .8); } }
}

let rT = 0;
function redraw() { buildWave(); drawWave(T); drawFlow(); if (STILL || !raf) seas.forEach(s => drawSea(s, T)); }
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(redraw, 120); });
drawFlow();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
})();
