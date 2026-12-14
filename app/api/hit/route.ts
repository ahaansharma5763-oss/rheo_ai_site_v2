import { NextRequest } from 'next/server'

/**
 * Cookieless visit counter (funnel session, 2026-12-14; Ahaan: "Yes, add it", 13 Dec). funnel.js sends one small beacon
 * per page view, per form started, per form sent and per booking click. Same-origin proxy to the n8n intake RD-20 in
 * HIT_WEBHOOK_URL with the header key HIT_WEBHOOK_KEY; both stay server-side.
 *
 * What is counted: the event, the page, the landing page, the referring site's host, the utm tags, which form, phone or
 * wide screen, and whether this was the first page of the visit. Nothing that identifies a person: no IP, no user agent,
 * no cookie, no id, no form contents. The user agent is read only to skip crawlers and to mark likely Meta ad checks
 * (flag 'suspect'), and is never forwarded.
 * Always answers 204: a counter must never break or slow a page.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TIMEOUT_MS = 3_000
const KEYS: Record<string, number> = {
  event: 20, path: 80, landing: 80, ref: 120, utm_source: 120, utm_medium: 120, utm_campaign: 120, utm_content: 120,
  form: 20, screen: 8,
}
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|meta-external|facebookcatalog|vercel-screenshot|curl|wget|python/i
// Meta's own landing-page checks (seen 13 Dec after an ad edit: same script twice, no referrer, a form sent before it
// was started) carry the ad's tags but come neither from instagram.com or facebook.com nor from their in-app browsers.
// Such hits are kept and marked 'suspect', never dropped, so a real visit opened outside the app still counts.
const META_TAG = /^(meta|facebook|fb|instagram|ig)$/i
const META_APP = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger/

const none = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

function clean(v: unknown, n: number): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
}

export async function POST(req: NextRequest) {
  if (BOT.test(req.headers.get('user-agent') || '')) return none()
  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 2_000) return none()
    body = JSON.parse(raw)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return none()
  } catch {
    return none()
  }
  const target = process.env.HIT_WEBHOOK_URL
  const key = process.env.HIT_WEBHOOK_KEY
  if (!target || !key) return none()

  const hit: Record<string, unknown> = Object.fromEntries(
    Object.entries(KEYS).map(([k, n]) => [k, clean(body[k], n)]).filter(([, v]) => v)
  )
  hit.first = body.first === true
  if (META_TAG.test(String(hit.utm_source || '')) && !hit.ref && !META_APP.test(req.headers.get('user-agent') || '')) hit.flag = 'suspect'
  // Local runs only: FORECAST_FORCE_TEST is never set in Vercel. Marks the hit TEST.
  hit.test = process.env.FORECAST_FORCE_TEST === '1'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Hit-Key': key },
      body: JSON.stringify(hit),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok && res.status !== 400) console.error(`[api/hit] intake answered ${res.status}`)
  } catch {
    console.error('[api/hit] intake failed')
  } finally {
    clearTimeout(timer)
  }
  return none()
}
