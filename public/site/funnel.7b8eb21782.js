/* Funnel (inbound plan, 2026-12-08). build.py loads this file before ui.js only when <repo>/funnel.json exists.
   Where this visit came from: kept in this tab only (sessionStorage) and sent only with a request the visitor makes,
   so the deal shows its source. Calendly links carry the same tags, so a call booked from the site shows where the
   visit began. ui.js calls window.rheoSource() when it sends the form; without this file it keeps its own UTM capture. */
(function () {
  'use strict';
  const track = (n, p) => { try { if (window.rheoTrack) window.rheoTrack(n, p || {}); } catch (x) {} };
  const SRC = (function () {
    const K = 'rheo_utm'; let s = {};
    try { s = JSON.parse(sessionStorage.getItem(K) || '{}') || {}; } catch (x) { s = {}; }
    new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_(source|medium|campaign|content|term)$/.test(k)) s[k] = String(v).slice(0, 120); });
    if (!s.landing) { s.landing = location.pathname.slice(0, 120); try { const u = new URL(document.referrer); if (u.host && u.host !== location.host) s.ref = u.host.slice(0, 120); } catch (x) {} }
    try { sessionStorage.setItem(K, JSON.stringify(s)); } catch (x) {}
    return s;
  })();
  window.rheoSource = function () {
    const out = Object.assign({}, SRC); out.page = location.pathname.slice(0, 120);
    if (window.__TOOL__) out.tool = String(window.__TOOL__).slice(0, 40);
    if (window.__FIT__) out.fit = String(window.__FIT__).slice(0, 300);
    const h = document.getElementById('f-heard'); if (h && h.value) out.heard = h.value.slice(0, 60);
    const n = document.getElementById('f-nurture'); if (n && n.checked) out.nurture = 'yes'; /* opt-in to the Loops notes, 2026-12-08 */
    return out;
  };
  // The next day a call can be booked, in IST: today on a weekday before 14:00, else the next weekday (computed here, not guessed).
  function bookDay() {
    const ist = new Date(Date.now() + 330 * 60000); let d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
    const wk = x => x.getUTCDay() >= 1 && x.getUTCDay() <= 5;
    if (!(wk(d) && ist.getUTCHours() < 14)) { do { d = new Date(d.getTime() + 86400000); } while (!wk(d)); }
    return d.toISOString().slice(0, 10);
  }
  // Phase 1 (2026-12-11): on phones, a bar with the booking button stays in reach while people scroll. It hides while a
  // booking button is already on screen, over the form, while typing, and on tool pages until the result shows.
  function bookBar() {
    if (innerWidth >= 900 || /^\/(free-list|call)\/?$/.test(location.pathname)) return;
    const src = document.querySelector('a.nav-book'); if (!src) return;
    const bar = document.createElement('div'); bar.id = 'bookbar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Book a call');
    bar.innerHTML = '<a class="btn" href="' + src.getAttribute('href') + '">' + (AGENTS ? 'Book a call' : 'Get more sales meetings') + '</a>' + (/^\/tools\/outbound-plan\/?$/.test(location.pathname) ? '<button class="lnk" type="button" data-open>Free list</button>' : '<a class="lnk" href="/tools/outbound-plan">Free plan</a>');
    document.body.appendChild(bar);
    const tool = document.getElementById('fc') || document.getElementById('ec') || document.getElementById('mk') || document.getElementById('op');
    const inView = new Set();
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)); upd(); }, { threshold: 0.6 });
    document.querySelectorAll('.cta-row .btn, #fc-go .btn').forEach(b => { if (!bar.contains(b)) io.observe(b); });
    let raf = 0;
    function upd() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const dr = document.getElementById('drawer'), ae = document.activeElement;
        const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
        const on = scrollY > innerHeight * 0.6 && !inView.size && !(dr && !dr.hidden && !dr.classList.contains('inline')) && !typing && !(tool && !window.__TOOL__);
        bar.classList.toggle('on', on);
        const c = document.getElementById('rheo-consent'); bar.style.bottom = c && c.offsetParent ? c.offsetHeight + 'px' : '0';
      });
    }
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); document.addEventListener('focusin', upd); document.addEventListener('focusout', upd); document.addEventListener('click', () => setTimeout(upd, 300));
    upd();
  }
  // /free-list is where the Meta ads land (Ahaan, 11 Dec: "Keep the free list"): that page keeps to what the ad offers.
  if (/^\/free-list\/?$/.test(location.pathname)) document.querySelectorAll('.nav-book, #nav a[data-page="oplan"]').forEach(x => x.remove());
  // /agents sells AI agents, not meetings: the booking buttons there say "Book a call" (copy check, 11 Dec)
  const AGENTS = /^\/agents\/?$/.test(location.pathname); if (AGENTS) document.querySelectorAll('.nav-book').forEach(x => { x.textContent = 'Book a call'; });
  // One-screen free list (Phase 2): ask "where did you hear about us" only when the visit carries no source.
  if (SRC.utm_source || SRC.ref) { const h = document.getElementById('f-heard'); if (h) { const l = h.closest('label'); if (l) l.hidden = true; } }

  // Phase 2 (2026-12-11): booking stays on Calendly's own page (an in-page sheet was tried and could not be shown to
  // load reliably). The link already opens on a set day (time, then details: 3 taps); here we also fill in the name,
  // email and website when this visit gave them, using Calendly's own link fields. A booking is counted on /call#booked,
  // where Calendly sends people back once Ahaan sets that redirect.
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="calendly.com/"]'); if (!a) return;
    const val = id => { const f = document.getElementById(id); return f && f.value ? f.value.trim() : ''; };
    try {
      const u = new URL(a.href), name = val('f-name'), email = val('f-mail') || val('fc-email') || val('ec-email'), site = val('f-site') || val('mk-site');
      if (name) u.searchParams.set('name', name); if (email) u.searchParams.set('email', email); if (site) u.searchParams.set('a1', site);
      a.href = u.toString();
    } catch (x) {}
  }, true);
  if (/^\/call\/?$/.test(location.pathname) && location.hash === '#booked') track('call_booked', { from: 'calendly_redirect' });
  bookBar();   // before ui.js runs, so its Free list button opens the form like every other
  function tagCalendly() {
    document.querySelectorAll('a[href*="calendly.com/"]').forEach((a) => {
      if (a.dataset.tagged) return;
      try {
        const u = new URL(a.href), p = { utm_source: SRC.utm_source || SRC.ref || 'direct', utm_medium: SRC.utm_medium || 'website', utm_campaign: SRC.utm_campaign || '', utm_content: location.pathname.slice(0, 100), utm_term: SRC.utm_content || '' };   // the ad hook (hookA..hookF) that brought the visit, so a booked call keeps it (11 Dec)
        for (const k in p) if (p[k]) u.searchParams.set(k, p[k]);
        const d = bookDay(); u.searchParams.set('month', d.slice(0, 7)); u.searchParams.set('date', d);   // opens on a day's times: one tap fewer (Phase 1)
        a.href = u.toString(); a.dataset.tagged = '1';
        a.addEventListener('click', () => track('call_click', { page: location.pathname }));
      } catch (x) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tagCalendly); else tagCalendly();
})();
