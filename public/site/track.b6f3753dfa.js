/* Visit counting (funnel session, 2026-12-08). One rule for every visitor: nothing loads until they choose Allow.
   build.py adds this file only when <repo>/funnel.json names a GA4 or Clarity ID (or FUNNEL_TRACK_PREVIEW=1: the bar shows, nothing loads).
   Events sent after Allow: free_list_submit, fit_check_complete, call_click, tool_optin (window.rheoTrack). Disclosed on /privacy. */
(function () {
  'use strict';
  var C = window.__TRACK__ || {}, K = 'rheo_consent', d = document, st = null, el = null;
  try { st = JSON.parse(localStorage.getItem(K) || 'null'); } catch (x) { st = null; }
  window.rheoTrack = function (name, p) { if (st && st.v === 'yes' && window.gtag) window.gtag('event', name, p || {}); };
  function load() {
    if (C.preview) { window.__TRACK_LOADED__ = 'preview: nothing loaded'; return; }
    if (C.ga4 && !window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', C.ga4);
      var g = d.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga4); d.head.appendChild(g);
    }
    if (C.clarity && !window.clarity) {
      window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      var c = d.createElement('script'); c.async = true; c.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(C.clarity); d.head.appendChild(c);
      window.clarity('consent');
    }
  }
  function save(v) { st = { v: v, on: new Date().toISOString().slice(0, 10) }; try { localStorage.setItem(K, JSON.stringify(st)); } catch (x) {} }
  function close() { if (el) { el.remove(); el = null; } }
  function bar() {
    if (el) return;
    if (!d.getElementById('rheo-consent-css')) {
      var s = d.createElement('style'); s.id = 'rheo-consent-css';
      s.textContent = '#rheo-consent{position:fixed;left:16px;bottom:16px;z-index:2147483000;max-width:min(520px,calc(100vw - 32px));background:#050E1D;color:#F4EDDF;box-shadow:inset 0 0 0 1px rgba(143,220,248,.32);padding:16px 18px;font:400 15px/1.5 Switzer,"Helvetica Neue",Arial,sans-serif}'
        + '#rheo-consent p{margin:0 0 12px;color:#F4EDDF}#rheo-consent a{color:#8FDCF8}#rheo-consent .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;opacity:1;width:auto;padding:0;margin:0;box-shadow:none;background:none;font-size:inherit}#rheo-consent .row:hover{background:none}'
        + '#rheo-consent button{height:44px;padding:0 18px;font:500 15px/1 Switzer,"Helvetica Neue",Arial,sans-serif;cursor:pointer;border:0;border-radius:0}'
        + '#rheo-consent .yes{background:#F4EDDF;color:#0B2147}#rheo-consent .no{background:transparent;color:#F4EDDF;box-shadow:inset 0 0 0 1px rgba(143,220,248,.45)}'
        + '#rheo-consent button:focus-visible{outline:2px solid #3FAEDE;outline-offset:2px}#rheo-consent .s{display:none}'
        /* phones: one slim strip at the bottom (funnel audit fix 2, 2026-12-10) */
        + '@media (max-width:600px){#rheo-consent{left:0;right:0;bottom:0;max-width:none;padding:8px 84px 8px 12px;display:flex;gap:10px;align-items:center;font-size:13px;line-height:1.35}'
        + '#rheo-consent p{flex:1 1 auto;min-width:0;margin:0}#rheo-consent .l{display:none}#rheo-consent .s{display:inline}#rheo-consent .row{flex:none;width:auto;flex-wrap:nowrap;gap:6px;margin:0;padding:0;border:0;box-shadow:none}#rheo-consent button{height:36px;padding:0 12px;font-size:13px;white-space:nowrap}}';
      d.head.appendChild(s);
    }
    el = d.createElement('div'); el.id = 'rheo-consent'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Analytics choice');
    el.innerHTML = '<p>May we use analytics tools? <span class="l">If you allow it, Google Analytics counts which pages are used, and Microsoft Clarity records how pages are scrolled and clicked. Those two load only if you allow. We also keep a simple count with no cookies either way. </span><span class="s">Google Analytics and Microsoft Clarity load only if you allow. </span><a href="/privacy">Privacy</a></p>'
      + '<div class="row"><button type="button" class="yes">Allow</button><button type="button" class="no">No thanks</button></div>';
    el.querySelector('.yes').addEventListener('click', function () { save('yes'); close(); load(); });
    el.querySelector('.no').addEventListener('click', function () {
      save('no'); close();
      if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      if (window.clarity) window.clarity('consent', false);
    });
    d.body.appendChild(el);
  }
  if (st && st.v === 'yes') load(); else if (!st) bar();
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-consent]');
    if (!b) return; e.preventDefault();
    try { localStorage.removeItem(K); } catch (x) {}
    st = null; bar();
  });
})();
