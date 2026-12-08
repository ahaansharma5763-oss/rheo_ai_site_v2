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
  function tagCalendly() {
    document.querySelectorAll('a[href*="calendly.com/"]').forEach((a) => {
      if (a.dataset.tagged) return;
      try {
        const u = new URL(a.href), p = { utm_source: SRC.utm_source || SRC.ref || 'direct', utm_medium: SRC.utm_medium || 'website', utm_campaign: SRC.utm_campaign || '', utm_content: location.pathname.slice(0, 100) };
        for (const k in p) if (p[k]) u.searchParams.set(k, p[k]);
        a.href = u.toString(); a.dataset.tagged = '1';
        a.addEventListener('click', () => track('call_click', { page: location.pathname }));
      } catch (x) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tagCalendly); else tagCalendly();
})();
