import { NextRequest, NextResponse } from 'next/server'
import { gate, ownOrigin, GATE_MESSAGE } from '@/lib/gate'
// Every market and five currencies since 2026-12-08 (Ahaan). Must match the form (deep/src/parts/form.html, ui.js BANDS)
// and RD-16's MARKETS and BANDS (raw/build-operator/specs/reply-desk/n8n/rd16-nodes.js).
const MARKETS = ['UAE', 'Saudi Arabia', 'Qatar', 'Rest of GCC', 'India', 'UK and Ireland', 'Rest of Europe', 'North America',
  'Australia and New Zealand', 'Rest of Asia', 'Other'] as const
const DEALS = [
  'Under AED 10,000', 'AED 10,000 to 50,000', 'AED 50,000 to 200,000', 'Over AED 200,000',
  'Under USD 3,000', 'USD 3,000 to 14,000', 'USD 14,000 to 55,000', 'Over USD 55,000',
  'Under Rs 2.5 lakh', 'Rs 2.5 lakh to 12 lakh', 'Rs 12 lakh to 50 lakh', 'Over Rs 50 lakh',
  'Under GBP 2,500', 'GBP 2,500 to 11,000', 'GBP 11,000 to 45,000', 'Over GBP 45,000',
  'Under EUR 2,500', 'EUR 2,500 to 12,000', 'EUR 12,000 to 50,000', 'Over EUR 50,000',
] as const

/**
 * Free list form endpoint (build b-009). The form lives in public/site, generated from raw/site-revamp-2026-10-30/deep.
 *
 * Same-origin proxy: validates the form, drops bots caught by the honeypot, and forwards to
 * the Reply Desk intake on n8n (RD-16) in FORECAST_WEBHOOK_URL with the header key FORECAST_WEBHOOK_KEY.
 * The webhook URL and key stay server-side.
 *
 * It never reports success it did not get: an unset URL or key, a timeout, a non-2xx answer or a body
 * without ok:true all return 502, and the form shows the error with the fallback address.
 * Nothing personal is logged, only the reason.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TIMEOUT_MS = 12_000

const LIMITS = { website: 200, sells: 400, buyers: 400, name: 100, role: 100, email: 254, phone: 30 } as const
type TextField = keyof typeof LIMITS

const EMAIL = /^[^\s@<>,;"()]{1,64}@[^\s@<>,;"()]+\.[^\s@<>,;"()]{2,}$/
const SITE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i
const PHONE = /^\+?[0-9 ()-]{7,24}$/

function clean(v: unknown): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
}

function pick(v: unknown, allowed: readonly string[]): string[] {
  if (!Array.isArray(v)) return []
  return [...new Set(v.map(clean).filter(x => allowed.includes(x)))]
}

function bad(message: string, fields?: string[]) {
  return NextResponse.json({ ok: false, message, fields }, { status: 400 })
}

const notForwarded = () => NextResponse.json({ ok: false, message: 'Not forwarded.' }, { status: 502 })

export async function POST(req: NextRequest) {
  if (!ownOrigin(req)) return NextResponse.json({ ok: false, message: 'Not allowed.' }, { status: 403 })   // security audit, 14 Dec
  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 8_000) return bad('Too long.')
    body = JSON.parse(raw)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('Bad request.')
  } catch {
    return bad('Bad request.')
  }

  // Honeypot: a field no person can see. Anything in it is a bot. Answer as if it worked, forward nothing.
  if (clean(body.company_url)) return NextResponse.json({ ok: true })

  const text: Record<TextField, string> = {
    website: clean(body.website),
    sells: clean(body.sells),
    buyers: clean(body.buyers),
    name: clean(body.name),
    role: clean(body.role),
    email: clean(body.email).toLowerCase(),
    phone: clean(body.phone),
  }
  const markets = pick(body.markets, MARKETS)
  const deal = DEALS.includes(clean(body.deal) as (typeof DEALS)[number]) ? clean(body.deal) : ''

  // "What you sell" and "who buys" are optional since 2026-12-10 (funnel audit fix 1): the website is enough to start.
  const required: TextField[] = ['website', 'name', 'email']
  const missing: string[] = required.filter(k => !text[k])
  if (!markets.length) missing.push('markets')
  if (!deal) missing.push('deal')
  if (missing.length) return bad('Please fill in every field.', missing)

  const tooLong = (Object.keys(text) as TextField[]).filter(k => text[k].length > LIMITS[k])
  if (tooLong.length) return bad('One of the answers is too long.', tooLong)
  if (!EMAIL.test(text.email)) return bad('Please check the email address.', ['email'])
  if (!SITE.test(text.website)) return bad('Please check the website address.', ['website'])
  if (text.phone && !PHONE.test(text.phone)) return bad('Please check the phone number.', ['phone'])

  // Every sign-up makes ahaan@rheoai.co.in send an email: a daily cap per visitor and for the site, so a script cannot
  // use this form to mail strangers (security audit, 14 Dec). If the gate cannot be reached the sign-up still goes
  // through: losing a real lead costs more, and RD-18/RD-16 run on the same server anyway.
  const g = await gate(req, 'mail')
  if (g === 'who' || g === 'all') return NextResponse.json({ ok: false, message: GATE_MESSAGE }, { status: 429 })
  if (g === 'down') console.error('[api] gate unreachable; sign-up allowed')
  const target = process.env.FORECAST_WEBHOOK_URL
  const key = process.env.FORECAST_WEBHOOK_KEY
  if (!target || !key) {
    console.error('[api/forecast] FORECAST_WEBHOOK_URL or FORECAST_WEBHOOK_KEY is not set; request not forwarded')
    return notForwarded()
  }

  // Where the visit came from (funnel, 2026-12-08): the UTM tags, plus the referring site's name (ref), the first page
  // (landing), the page the form was sent from (page), the tool used first (tool), the fit check answers (fit) and the
  // optional "Where did you hear about us?" (heard) and the opt-in to the Loops notes (nurture=yes, 2026-12-08). RD-16 stores this object as-is in rd_forecast.utm; reply_sync turns
  // it into the deal's source. Unknown keys are dropped.
  const SOURCE_KEYS: Record<string, number> = {
    utm_source: 120, utm_medium: 120, utm_campaign: 120, utm_content: 120, utm_term: 120,
    ref: 120, landing: 120, page: 120, tool: 40, fit: 300, heard: 60, nurture: 3,
  }
  const utm = typeof body.utm === 'object' && body.utm && !Array.isArray(body.utm)
    ? Object.fromEntries(
        Object.entries(body.utm as Record<string, unknown>)
          .filter(([k]) => k in SOURCE_KEYS)
          .map(([k, v]) => [k, clean(v).slice(0, SOURCE_KEYS[k])])
          .filter(([, v]) => v)
      )
    : {}
  const page = /^\/[a-z0-9/-]{0,80}$/i.test(String(utm.page || '')) ? String(utm.page) : '/free-list'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forecast-Key': key },
      body: JSON.stringify({
        ...text,
        markets,
        deal,
        utm,
        page,
        // Local test runs only: never set in Vercel. Marks the submission TEST end to end.
        test: process.env.FORECAST_FORCE_TEST === '1',
        ts: new Date().toISOString(),
      }),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      console.error(`[api/forecast] intake answered ${res.status}`)
      return notForwarded()
    }
    // Only an explicit {"ok":true}, sent by the intake after the row is saved, counts as received.
    const reply = (await res.json().catch(() => null)) as { ok?: unknown } | null
    if (!reply || reply.ok !== true) {
      console.error('[api/forecast] intake did not confirm the request was saved')
      return notForwarded()
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    const reason = err instanceof Error && err.name === 'AbortError' ? 'timed out' : 'failed'
    console.error(`[api/forecast] intake ${reason}`)
    return notForwarded()
  } finally {
    clearTimeout(timer)
  }
}
