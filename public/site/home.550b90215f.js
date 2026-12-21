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
// a booked meeting: a gold dot with a thin ring that breathes, cleared of the points around it
function gold(x, X, Y, r, glow, ground) { x.fillStyle = 'rgba(' + ground + ',.9)'; x.beginPath(); x.arc(X, Y, r * 2.3, 0, 7); x.fill(); x.fillStyle = '#B8933F'; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.strokeStyle = rgba(C.gold, .62 * glow); x.lineWidth = 1; x.beginPath(); x.arc(X, Y, r * 2, 0, 7); x.stroke(); }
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
  // the ten: gold dots spread along the upper edge of the wave, the same ten the rest of the page follows
  const G = [], top = []; for (let i = 0; i < k; i++) if (P[i * 6 + 5] < .34 && P[i * 6] < w * .97) top.push(i); top.sort((a, b) => P[a * 6] - P[b * 6]);
  for (let j = 0; j < 10 && top.length > 99; j++) G.push(top[Math.floor((.05 + j * .1) * top.length)]);
  WV = { P, n: k, w, h, sc, G };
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
  WV.G.forEach((i, j) => { const bx = P[i * 6], by = P[i * 6 + 1], v = P[i * 6 + 5], r = ph ? 2.6 : 4; gold(x, bx + Math.cos(t * .7 - by * .02) * 2 * sw, by + Math.sin(t * .9 - bx * .016 + v * 2.2) * 2.6 * sw, r, STILL ? .6 : .6 + .4 * Math.sin(t * 1.6 + j * 2.1), '251,246,235'); });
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

/* ---------- 3. the two skylines: a dot for every 10 emails, a gold one for every booked meeting ---------- */
const ease = v => { v = clamp(v, 0, 1); return 1 - Math.pow(1 - v, 3); };
const CNUM = { london: [2000, 20], singapore: [2800, 12] };
const cities = $$('canvas[data-city]').map((cv, q) => ({ cv, name: cv.dataset.city, on: false, t0: 0, D: null, key: '', q }));
function drawCity(c, now) {
  if (!window.__CITY__) return false;
  const { x, w, h } = fit(c.cv), k = w + 'x' + h, [n, g] = CNUM[c.name];
  if (k !== c.key) {
    c.key = k; const { o, W, H } = window.__CITY__(c.name, Math.round(n * .84)), R = rng(5 + c.q), s = Math.min(w / W, h * .84 / H), x0 = (w - W * s) / 2, y0 = h * .84 - H * s, P = [], Z = [], G = [];
    o.forEach(p => P.push([x0 + p[0] * s, y0 + p[1] * s, R()]));
    for (let i = o.length; i < n; i++) { const v = Math.pow(R(), 1.2); Z.push([x0 + R() * W * s, h * .862 + v * h * .13, 1 - v * .75, R() * 6.283]); }
    const band = o.map((p, i) => i).filter(i => o[i][1] > 60 && o[i][1] < 370).sort((a, b) => o[a][0] - o[b][0]);   // one window in each strip of the city
    for (let j = 0; j < g; j++) G.push(band[Math.floor((j + .2 + R() * .6) / g * band.length)]);
    c.D = { P, Z, G, r: Math.max(.95, 19 * s * .145) };
  }
  if (!c.t0) c.t0 = now; const p = STILL ? 1 : clamp((now - c.t0) / 1900, 0, 1), t = STILL ? 0 : now / 1000, { P, Z, G, r } = c.D; x.clearRect(0, 0, w, h);
  x.fillStyle = rgba(C.prus, .92); for (const a of P) { const e = ease((p - a[2] * .35 - (1 - a[1] / h) * .2) / .45); if (e <= 0) continue; dot(x, a[0], h * .86 + (a[1] - h * .86) * e, r); }
  for (const a of Z) { x.fillStyle = rgba(C.ocean, .6 * a[2] * p); dot(x, a[0] + Math.sin(t * .6 + a[3]) * 2.4, a[1] + Math.sin(t * .9 + a[0] * .03) * 1.4, r * .9); }
  G.forEach((i, j) => { const e = ease((p - .62 - j / G.length * .22) / .16); if (e > 0) gold(x, P[i][0], P[i][1], Math.max(2.6, r * 2.5) * e, STILL ? .8 : .6 + .4 * Math.sin(t * 1.5 + j * 1.9), '251,246,235'); });
  return true;
}

/* ---------- 4. the four steps: your market, the reasons, the emails, the calls ---------- */
const TEN = [3, 9, 14, 22, 31, 40, 47, 58, 66, 77], CALLS = [[1, 0], [3, 0], [0, 1], [2, 1], [4, 1], [1, 2], [3, 2], [0, 3], [2, 3], [4, 3]];
const steps = $$('canvas[data-flow]').map(cv => ({ cv, k: +cv.dataset.flow, on: false, t0: 0 }));
function drawStep(s, now) {
  const { x, w, h } = fit(s.cv), R = rng(11 + s.k), mid = h / 2, u = Math.min(w, h * 1.45), l = (w - u) / 2, rr = 1.15; x.clearRect(0, 0, w, h);
  if (!s.t0) s.t0 = now; const t = STILL ? 9 : (now - s.t0) / 1000, p = STILL ? 1 : clamp((t - s.k * .22) / 1.3, 0, 1);
  if (s.k === 0) {   // the whole market, and the buyers you describe ringed inside it
    const cx = w / 2, rad = h * .25;
    for (let i = 0; i < 620; i++) { const a = R() * 6.283, d = Math.pow(R(), .6), px = cx + Math.cos(a + (1 - ease(p)) * .7) * d * u * .46, py = mid + Math.sin(a + (1 - ease(p)) * .7) * d * h * .46, inn = Math.hypot(px - cx, py - mid) < rad * .9; x.fillStyle = rgba(inn ? C.prus : C.ocean, (inn ? .3 + .6 * p : .3)); dot(x, px, py, rr); }
    const e = ease((p - .3) / .7); x.strokeStyle = rgba(C.prus, .9); x.lineWidth = 1.5; x.beginPath(); x.arc(cx, mid, rad, -1.57, -1.57 + 6.283 * e); x.stroke();
  } else if (s.k === 1) {   // a field of companies; ten have a dated reason
    const cols = 12, rows = 7, gw = u * .92, gh = h * .84;
    for (let i = 0; i < cols * rows; i++) { if (TEN.includes(i)) continue; x.fillStyle = rgba(C.ocean, .42); dot(x, l + u * .04 + (i % cols + .5) / cols * gw, h * .08 + (Math.floor(i / cols) + .5) / rows * gh, rr * 1.1); }
    TEN.forEach((i, j) => { const e = ease((p - j * .07) / .3); if (e > 0) { const X = l + u * .04 + (i % cols + .5) / cols * gw, Y = h * .08 + (Math.floor(i / cols) + .5) / rows * gh; x.fillStyle = '#B8933F'; x.beginPath(); x.arc(X, Y, 4 * e, 0, 7); x.fill(); } });
  } else if (s.k === 2) {   // three short emails, each a line of points, to the one person who signs
    const e0 = l + u * .06, e1 = l + u * .86;
    [-.32, 0, .32].forEach((o, j) => { const y0 = mid + o * h, at = q => [e0 + (e1 - e0) * q, y0 + (mid - y0) * q * q]; for (let i = 0; i <= 54; i++) { const q = i / 54; if (q > ease(p) + .001) break; x.fillStyle = rgba(C.ocean, .35 + q * .5); dot(x, ...at(q), rr); }
      if (p === 1 && !STILL) { const q = ((t * .32 + j / 3) % 1), [X, Y] = at(q); x.fillStyle = rgba(C.prus, Math.min(1, (1 - q) * 6, q * 6)); x.fillRect(X - 5, Y - 3.5, 10, 7); } });
    x.fillStyle = 'rgb(251,246,235)'; x.beginPath(); x.arc(e1, mid, 13, 0, 7); x.fill(); x.strokeStyle = rgba(C.prus, .9); x.lineWidth = 1.5; x.stroke(); x.fillStyle = rgba(C.prus, 1); x.beginPath(); x.arc(e1, mid, 4.5, 0, 7); x.fill();
  } else {   // your month, with the ten calls in it
    const kh = h * .84, ch = kh / 4, cw = Math.min(u * .92 / 5, ch * 1.5), x0 = (w - cw * 5) / 2, y0 = (h - kh) / 2; x.strokeStyle = rgba(C.prus, .26); x.lineWidth = 1;
    for (let c = 0; c <= 5; c++) { x.beginPath(); x.moveTo(x0 + c * cw, y0); x.lineTo(x0 + c * cw, y0 + kh); x.stroke(); } for (let r = 0; r <= 4; r++) { x.beginPath(); x.moveTo(x0, y0 + r * ch); x.lineTo(x0 + cw * 5, y0 + r * ch); x.stroke(); }
    CALLS.forEach(([c, r], j) => { const e = ease((p - j * .07) / .3); if (e > 0) { x.fillStyle = '#B8933F'; x.beginPath(); x.arc(x0 + (c + .5) * cw, y0 + (r + .5) * ch - (1 - e) * 14, 4.6 * e, 0, 7); x.fill(); } });
  }
  return s.k === 2 || p < 1;
}
const art = [...cities.map(c => [c, drawCity]), ...steps.map(s => [s, drawStep])]; let aRaf = 0;
function artLoop(now) { aRaf = 0; let more = false; art.forEach(([o, f]) => { if (o.on && (f(o, now) || f === drawCity)) more = true; }); if (more && !STILL) aRaf = requestAnimationFrame(artLoop); }
if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { es.forEach(e => { const o = art.find(([a]) => a.cv === e.target); o[0].on = e.isIntersecting; }); if (!aRaf) aRaf = requestAnimationFrame(artLoop); }, { threshold: .15 }); art.forEach(([o]) => io.observe(o.cv)); }
else art.forEach(([o]) => { o.on = true; });
setTimeout(() => { if (document.hidden) art.forEach(([o, f]) => { o.t0 = -1e6; f(o, 0); }); }, 2600);   // a hidden tab still gets finished drawings

/* ---------- 5. the ten dots of the guarantee ---------- */
const ten = document.getElementById('hm-ten'), held = document.getElementById('hm-held'), out = document.getElementById('hm-out');
if (ten && held && out) {
  const dots = [...ten.querySelectorAll('i')];
  const say = () => {
    const n = +held.value, m = 10 - n; dots.forEach((d, i) => { const on = i < n; d.classList.toggle('on', on); if (on) d.textContent = ''; else if (!d.firstChild) d.innerHTML = '<u>1/10</u>'; });
    held.setAttribute('aria-valuetext', n + (n === 1 ? ' meeting held' : ' meetings held'));
    out.firstElementChild.textContent = m === 0 ? 'All 10 meetings held.' : n === 0 ? 'No meetings held.' : n + (n === 1 ? ' meeting' : ' meetings') + ' held, ' + m + ' missed.';
    out.lastElementChild.textContent = m === 0 ? 'You pay that month\'s fee, and nothing comes back.' : n === 0 ? 'You get all of that month\'s fee back.' : 'You get ' + m + (m === 1 ? ' tenth' : ' tenths') + ' of that month\'s fee back.';
  };
  let down = false; const at = e => { const r = ten.firstElementChild.getBoundingClientRect(), v = clamp(Math.ceil((e.clientX - r.left) / r.width * 10), 0, 10); if (v !== +held.value) { held.value = v; say(); } };
  ten.addEventListener('pointerdown', e => { down = true; ten.setPointerCapture(e.pointerId); at(e); held.focus({ preventScroll: true }); e.preventDefault(); });
  ten.addEventListener('pointermove', e => { if (down) at(e); }); ['pointerup', 'pointercancel'].forEach(k => ten.addEventListener(k, () => { down = false; }));
  held.addEventListener('input', say); say();
}

/* ---------- 6. the free tool's first question, asked here ---------- */
const form = document.getElementById('hm-form');
if (form) form.addEventListener('submit', () => { try { sessionStorage.setItem('bm-site', document.getElementById('hm-site').value.trim().slice(0, 120)); } catch (e) { /* private mode: they type it again */ } });   // handed over in the tab, never in the address

let rT = 0;
function redraw() { buildWave(); drawWave(T); if (STILL || !raf) seas.forEach(s => drawSea(s, T)); art.forEach(([o, f]) => { if (o.t0 || STILL) f(o, performance.now()); }); }
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(redraw, 120); });
if (STILL) art.forEach(([o, f]) => f(o, 0));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildWave(); drawWave(T); });
})();

/* Preview 21-22 Dec 2026: the campaign room in "How it works". Text never waits on this script.
   Like the case studies: the window stays pinned while the stages scroll past, and it changes screen when a stage crosses a fixed line.
   Wide screens: side by side. Narrow screens: pinned under the menu, stages below. Each screen shrinks to fit the window. */
(function () {
  const sec = document.querySelector('.dx'); if (!sec) return;
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = [...sec.querySelectorAll('.dx-steps li')];
  const scrs = [...sec.querySelectorAll('.dx-scr')];
  const nav = sec.querySelector('.dx-nav'), navs = [...sec.querySelectorAll('.dx-nav li')];
  const win = sec.querySelector('.dx-win'), box = sec.querySelector('.dx-screens');
  const ct = sec.querySelector('.dx-ct u'), cl = sec.querySelector('.dx-cl');
  const narrow = matchMedia('(max-width: 899px)');
  const timers = new WeakMap();
  sec.classList.add('dx-js');

  function type(el) {
    const full = el.dataset.text; clearInterval(timers.get(el));
    if (STILL) { el.textContent = full; return; }
    let n = 0; el.textContent = ''; el.classList.add('typing');
    const step = Math.max(2, Math.round(full.length / 60));
    timers.set(el, setInterval(() => { n = Math.min(full.length, n + step); el.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(timers.get(el)); el.classList.remove('typing'); } }, 22));
  }
  function count(el) {
    const end = +el.dataset.n; if (STILL) return; const t0 = performance.now(), dur = 900;
    (function f(now) { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(end * e).toLocaleString('en-GB'); if (k < 1) requestAnimationFrame(f); else el.textContent = end.toLocaleString('en-GB'); })(t0);
  }
  function play(scr) {
    scr.classList.remove('play'); void scr.offsetWidth; scr.classList.add('play');
    scr.querySelectorAll('.dx-type').forEach(type);
    scr.querySelectorAll('[data-n]').forEach(count);
  }
  function mark(i) {
    const li = navs[i]; if (!li || !li.offsetHeight) return;
    nav.style.setProperty('--y', li.offsetTop + 'px'); nav.style.setProperty('--h', li.offsetHeight + 'px');
  }

  // Shrink a screen whose content is taller than the window, measured with its full text.
  function fit() {
    const H = box.clientHeight; if (!H) return;
    scrs.forEach(scr => {
      scr.querySelectorAll('.dx-type').forEach(el => { if (!el.classList.contains('typing')) el.textContent = el.dataset.text; });
      let k = 1;
      for (let n = 0; n < 3; n++) {
        Object.assign(scr.style, { scale: k === 1 ? '' : String(k), transformOrigin: '0 0', right: k === 1 ? '' : 'auto', bottom: k === 1 ? '' : 'auto', width: k === 1 ? '' : (100 / k) + '%', height: k === 1 ? '' : (100 / k) + '%' });
        const need = scr.scrollHeight * k; if (need <= H + 1) break;
        k = Math.max(.55, k * H / need * .98);
      }
    });
  }

  let cur = -1;
  function show(i) {
    if (i === cur) return; const prev = cur; cur = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
    navs.forEach((s, k) => s.classList.toggle('on', k === i));
    mark(i);
    if (ct) { ct.textContent = String(i + 1).padStart(2, '0'); ct.classList.remove('tick'); void ct.offsetWidth; ct.classList.add('tick'); }
    if (cl) cl.textContent = ' · ' + scrs[i].dataset.label;
    const down = prev < 0 || i > prev;
    scrs.forEach((s, k) => {
      if (k === i) { s.classList.remove('out'); s.style.transform = down ? '' : 'translateY(-26px)'; void s.offsetWidth; s.style.transform = ''; s.classList.add('on'); }
      else if (k === prev) { s.classList.remove('on'); s.classList.toggle('out', down); }
      else s.classList.remove('on', 'out');
    });
    play(scrs[i]);
  }

  // The active stage is the last one whose top has passed the line: mid-screen when side by side, just under the window when it is pinned on top.
  function pick() {
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    let line = innerHeight * .55;
    if (narrow.matches) { const wb = win.getBoundingClientRect().bottom; line = wb + (innerHeight - wb) * .4; }
    let k = 0; steps.forEach((e, i) => { if (e.getBoundingClientRect().top < line) k = i; });
    show(k);
  }
  function navh() { const n = document.getElementById('nav'); if (n) sec.style.setProperty('--navh', n.offsetHeight + 'px'); }

  navh(); fit(); pick(); if (cur < 0) show(0);
  addEventListener('scroll', pick, { passive: true });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { navh(); fit(); mark(cur); pick(); }, 120); }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
