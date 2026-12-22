import { NextRequest, NextResponse } from 'next/server'
import { gate, ownOrigin, GATE_MESSAGE } from '@/lib/gate'

/**
 * Email-only sign-up for the free tools (funnel, 2026-12-08; Ahaan approved decision 4.2). First tool: the 2027 buying
 * dates (/tools/2027-buying-dates). Same-origin proxy to the Reply Desk opt-in intake on n8n (RD-18) in OPTIN_WEBHOOK_URL
 * with the header key OPTIN_WEBHOOK_KEY; both stay server-side. RD-18 saves the row, adds the address to Loops for the
 * monthly dated note, drafts Ahaan's thank-you in Gmail (he sends it) and sends him a card.
 *
 * It never reports success it did not get: an unset URL or key, a timeout, a non-2xx answer or a body without ok:true all
 * return 502. Nothing personal is logged.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TIMEOUT_MS = 12_000
// fit-check: "Email me this result" under the fit check answer (funnel audit fix 1, 2026-12-10)
// email-check: "Email me the fix list" on the cold email safety check (funnel audit fix 4, 2026-12-10)
// outbound-plan: the outbound plan calculator (2026-12-11), gated on name, email and website
// teardown: the 10-Meeting Teardown request, website (utm.site) and work email (2026-12-23)
const TOOLS = ['2027-buying-dates', 'agent-check', 'fit-check', 'email-check', 'outbound-plan', 'teardown'] as const
const EMAIL = /^[^\s@<>,;"()]{1,64}@[^\s@<>,;"()]+\.[^\s@<>,;"()]{2,}$/
const SOURCE_KEYS: Record<string, number> = {
  utm_source: 120, utm_medium: 120, utm_campaign: 120, utm_content: 120, utm_term: 120,
  ref: 120, landing: 120, page: 120, tool: 40, heard: 60, fit: 300, nurture: 3, check: 300, plan: 300, name: 100, site: 120,
}

function clean(v: unknown): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
}

const bad = (message: string, fields?: string[]) => NextResponse.json({ ok: false, message, fields }, { status: 400 })
const notForwarded = () => NextResponse.json({ ok: false, message: 'Not forwarded.' }, { status: 502 })

export async function POST(req: NextRequest) {
  if (!ownOrigin(req)) return NextResponse.json({ ok: false, message: 'Not allowed.' }, { status: 403 })   // security audit, 14 Dec
  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 4_000) return bad('Too long.')
    body = JSON.parse(raw)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('Bad request.')
  } catch {
    return bad('Bad request.')
  }

  // Honeypot: a field no person can see. Anything in it is a bot. Answer as if it worked, forward nothing.
  if (clean(body.company_url)) return NextResponse.json({ ok: true })

  const email = clean(body.email).toLowerCase()
  const tool = clean(body.tool)
  if (!email || email.length > 254 || !EMAIL.test(email)) return bad('Please check the email address.', ['email'])
  if (!(TOOLS as readonly string[]).includes(tool)) return bad('Bad request.', ['tool'])

  const utm = typeof body.utm === 'object' && body.utm && !Array.isArray(body.utm)
    ? Object.fromEntries(
        Object.entries(body.utm as Record<string, unknown>)
          .filter(([k]) => k in SOURCE_KEYS)
          .map(([k, v]) => [k, clean(v).slice(0, SOURCE_KEYS[k])])
          .filter(([, v]) => v)
      )
    : {}

  // Every sign-up makes ahaan@rheoai.co.in send an email: a daily cap per visitor and for the site, so a script cannot
  // use this form to mail strangers (security audit, 14 Dec). If the gate cannot be reached the sign-up still goes
  // through: losing a real lead costs more, and RD-18/RD-16 run on the same server anyway.
  const g = await gate(req, 'mail')
  if (g === 'who' || g === 'all') return NextResponse.json({ ok: false, message: GATE_MESSAGE }, { status: 429 })
  if (g === 'down') console.error('[api] gate unreachable; sign-up allowed')
  const target = process.env.OPTIN_WEBHOOK_URL
  const key = process.env.OPTIN_WEBHOOK_KEY
  if (!target || !key) {
    console.error('[api/optin] OPTIN_WEBHOOK_URL or OPTIN_WEBHOOK_KEY is not set; request not forwarded')
    return notForwarded()
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Optin-Key': key },
      // Local test runs only: FORECAST_FORCE_TEST is never set in Vercel. Marks the sign-up TEST end to end.
      body: JSON.stringify({ email, tool, utm, test: process.env.FORECAST_FORCE_TEST === '1', ts: new Date().toISOString() }),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      console.error(`[api/optin] intake answered ${res.status}`)
      return notForwarded()
    }
    const reply = (await res.json().catch(() => null)) as { ok?: unknown } | null
    if (!reply || reply.ok !== true) {
      console.error('[api/optin] intake did not confirm the sign-up was saved')
      return notForwarded()
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    const reason = err instanceof Error && err.name === 'AbortError' ? 'timed out' : 'failed'
    console.error(`[api/optin] intake ${reason}`)
    return notForwarded()
  } finally {
    clearTimeout(timer)
  }
}
