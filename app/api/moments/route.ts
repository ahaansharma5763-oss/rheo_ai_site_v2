import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { normDomain } from '../email-check/evaluate.mjs'
import { readSite } from './site.mjs'
import { schema as briefSchema, prompt as briefPrompt, shape as briefShape, preview, LIVE_MOMENTS } from './brief.mjs'
import { scan, pick, REGIONS } from './scan.mjs'
import { schema as campSchema, prompt as campPrompt, shape as campShape, GUARANTEE } from './campaign.mjs'
import { sign, verify } from './token.mjs'
import { createHmac } from 'node:crypto'

/**
 * Buying Moments scan (funnel session, 14 Dec 2026; Ahaan: "Yes, build it", "Yes, start Phase 1").
 * /tools/buying-moments posts three steps:
 *   read   { website }                      homepage (site.mjs) -> Claude call 1 -> the brief and the top of the profile
 *   scan   { token, regions, deal, edits }  Companies House: new companies in their buyer industries, last 30 days
 *   unlock { token, name, email, ... }      Claude call 2 (the campaign), the full result, and RD-18 emails it
 * Nothing is stored here: a signed token carries the read between steps. Before the gate the page gets the count and
 * three companies; the rest never leave the server until the visitor gives a name and work email.
 * Fails closed: without MOMENTS_KEY, MOMENTS_MODEL and MOMENTS_SECRET it answers 503 and the page offers the free list.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const HOUR = 3_600_000, PER_HOUR = 4
const HITS = new Map<string, number[]>()
const READS = new Map<string, { at: number; brief: ReturnType<typeof briefShape> }>()
const SCANS = new Map<string, { at: number; res: Awaited<ReturnType<typeof scan>> }>()
const EMAIL = /^[^\s@<>,;"()]{1,64}@[^\s@<>,;"()]+\.[^\s@<>,;"()]{2,}$/
const SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref', 'landing', 'page']
const DEALS = ['under 5k', '5k to 25k', '25k to 100k', 'over 100k', 'not sure']
const REST = 'The scan is not available right now. Ask for your free list instead and a person reads your site.'

const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (status: number, message: string, why = '') => json({ ok: false, message, why }, status)
const clean = (v: unknown, n: number) => typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : ''

async function ask(key: string, model: string, system: string, user: string, schema: object, maxTokens: number) {
  // Local test only: MOMENTS_MODEL=stub returns a fixed answer, so the page can be tried before the capped key exists.
  if (model === 'stub' && process.env.NODE_ENV !== 'production') {
    const isBrief = 'industries' in ((schema as { properties?: object }).properties || {})
    return isBrief
      ? { readable: true, b2b: 'yes', sells: 'Commercial cleaning for offices (stand-in read for local testing)', buyers: 'Professional firms with offices of 10 to 200 staff',
          proof: [], industries: [{ name: 'Law firms', why: 'Client rooms must look right every day', codes: ['69101', '69102'] }, { name: 'Accountants', why: 'Busy offices with client visits', codes: ['69201', '69202', '69203'] }],
          size: '10 to 200 staff', titles: [{ title: 'Office Manager', why: 'Runs the office and its suppliers' }, { title: 'Practice Manager', why: 'Signs supplier contracts' }],
          moments: [{ type: 'new_company', why: 'A new firm sets up suppliers in its first months' }, { type: 'moved_office', why: 'A new office needs a cleaner from day one' }], uk_buyers: 'yes' }
      : { angle: 'A new firm wants its office right before clients arrive (stand-in campaign).', touches: [{ when: 'Day 1', point: 'Offer a first clean before they open' }, { when: 'Day 4', point: 'A short note on how we work with small firms' }, { when: 'Day 9', point: 'Ask who looks after the office' }],
          email: { subject: 'your new office', body: 'Hi,\n\nWe saw you registered recently. When your office opens, we can give it a first clean free so it is ready for clients.\n\nWho looks after the office for you?\n\nBest,' } }
  }
  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 40_000 })
  const res = await client.messages.create({
    model, max_tokens: maxTokens,
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: user }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
  } as Anthropic.MessageCreateParamsNonStreaming)
  if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') throw new Error('stop ' + res.stop_reason)
  const text = res.content.filter(b => b.type === 'text').map(b => (b as { text: string }).text).join('')
  return JSON.parse(text)
}

// The shared daily gate (n8n RD-21): one count for every server, so the caps hold. Fails closed: no answer, no call.
// The visitor is counted by an HMAC of their IP and the day, never by the address itself.
async function gate(req: NextRequest, kind: 'ai' | 'scan' | 'mail'): Promise<'ok' | 'who' | 'all' | 'down'> {
  const url = process.env.GATE_URL, key = process.env.GATE_KEY, secret = process.env.MOMENTS_SECRET || ''
  if (!url || !key) return 'down'
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)
  const who = createHmac('sha256', secret).update(ip + '|' + day).digest('hex').slice(0, 32)
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Gate-Key': key }, body: JSON.stringify({ kind, who }), signal: AbortSignal.timeout(4000), cache: 'no-store' })
    const j = await r.json().catch(() => null) as { ok?: boolean; why?: string } | null
    if (r.ok && j && j.ok === true) return 'ok'
    return j && (j.why === 'who' || j.why === 'all') ? j.why : 'down'
  } catch { return 'down' }
}
const GATED: Record<string, string> = {
  who: 'You have run several scans today. Please try again tomorrow, or ask for your free list.',
  all: 'The scan has reached its limit for today. Please try again tomorrow, or ask for your free list.',
  down: 'The scan is not available right now. Ask for your free list instead and a person reads your site.',
}

function limited(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  const recent = (HITS.get(ip) || []).filter(t => Date.now() - t < HOUR)
  if (recent.length >= PER_HOUR) return true
  HITS.set(ip, [...recent, Date.now()])
  return false
}

async function runScan(tok: { domain: string; brief: ReturnType<typeof briefShape>; regions: string[] }, chKey: string) {
  const k = tok.domain + '|' + tok.regions.join(',')
  const hit = SCANS.get(k)
  if (hit && Date.now() - hit.at < 2 * HOUR) return hit.res
  // Only the two buyer groups the model ranks first: broader scans run into thousands and stop meaning much (dry run, 14 Dec).
  const res = await scan(tok.brief.industries.slice(0, 2), tok.regions, { key: chKey })
  SCANS.set(k, { at: Date.now(), res })
  return res
}

// Expired entries are deleted, so nothing is kept longer than the privacy page says.
function purge() {
  const now = Date.now()
  for (const [k, v] of READS) if (now - v.at > 6 * HOUR) READS.delete(k)
  for (const [k, v] of SCANS) if (now - v.at > 2 * HOUR) SCANS.delete(k)
  for (const [k, v] of HITS) { const r = v.filter(t => now - t < HOUR); if (r.length) HITS.set(k, r); else HITS.delete(k) }
}

export async function POST(req: NextRequest) {
  purge()
  const origin = req.headers.get('origin') || ''
  if (origin && !/^https?:\/\/(localhost(:\d+)?|(www\.)?rheoai\.co\.in|[a-z0-9-]+\.vercel\.app)$/i.test(origin)) return fail(403, 'Not allowed.')
  let body: Record<string, unknown> = {}
  try {
    const raw = await req.text()
    if (raw.length > 16_000) return fail(400, 'Too long.')
    body = JSON.parse(raw) || {}
  } catch { return fail(400, 'Bad request.') }
  if (clean(body.company_url, 200)) return fail(400, 'Bad request.')   // honeypot

  const key = process.env.MOMENTS_KEY, model = process.env.MOMENTS_MODEL, secret = process.env.MOMENTS_SECRET, chKey = process.env.COMPANIES_HOUSE_KEY
  if (!key || !model || !secret || !chKey || !process.env.GATE_URL || !process.env.GATE_KEY) return fail(503, REST, 'off')
  const step = clean(body.step, 10)

  if (step === 'read') {
    const domain = normDomain(body.website)
    if (!domain) return fail(400, 'Please enter your website, like yourcompany.com.')
    let brief = (READS.get(domain) && Date.now() - READS.get(domain)!.at < 6 * HOUR) ? READS.get(domain)!.brief : null
    if (!brief) {
      if (limited(req)) return fail(429, 'You have run a few scans in a short time. Please try again in an hour, or ask for your free list.', 'limit')
      const g = await gate(req, 'ai')
      if (g !== 'ok') return fail(g === 'down' ? 503 : 429, GATED[g], 'gate-' + g)
      const site = await readSite(domain)
      if (!site.ok) return fail(422, site.why === 'thin'
        ? 'Your homepage shows too little text for us to read. Ask for your free list and a person reads it.'
        : 'We could not open ' + domain + '. Check the address, or ask for your free list and a person reads it.', site.why)
      try {
        const p = briefPrompt(domain, site.text)
        brief = briefShape(await ask(key, model, p.system, p.user, briefSchema(), 3000), site.text)
      } catch (e) {
        console.error('[api/moments] read failed: ' + (e instanceof Anthropic.APIError ? 'api' + (e.status || '') : 'parse'))
        return fail(503, REST, 'model')
      }
      READS.set(domain, { at: Date.now(), brief })
    }
    if (!brief.readable) return fail(422, 'We could not tell from your homepage what you sell. Ask for your free list and a person reads it.', 'unreadable')
    return json({ ok: true, domain, ...preview(brief), token: sign({ domain, brief }, secret) })
  }

  const tok = verify(body.token, secret) as { domain: string; brief: ReturnType<typeof briefShape>; regions?: string[]; deal?: string } | null
  if (!tok) return fail(400, 'This scan has expired. Please start again.', 'token')

  if (step === 'scan') {
    // The visitor may correct the two lines we read; codes and moments stay as read.
    const sells = clean(body.sells, 200), buyers = clean(body.buyers, 200)
    if (sells) tok.brief.sells = sells
    if (buyers) tok.brief.buyers = buyers
    const outside = body.regions === 'outside'
    const regions = Array.isArray(body.regions) ? [...new Set(body.regions.map(String).filter(r => r in REGIONS))] : []
    const deal = DEALS.includes(String(body.deal)) ? String(body.deal) : 'not sure'
    const next = sign({ domain: tok.domain, brief: tok.brief, regions, deal, outside }, secret)
    if (tok.brief.b2b === 'no') return json({ ok: true, consumer: true, token: next })
    if (outside) return json({ ok: true, outside: true, token: next, more: preview(tok.brief).more })
    if (!tok.brief.moments.some((m: { type: string }) => LIVE_MOMENTS.includes(m.type)) || !tok.brief.industries.length)
      return json({ ok: true, live: false, token: next, more: preview(tok.brief).more })
    const g = await gate(req, 'scan')
    if (g !== 'ok') return fail(g === 'down' ? 503 : 429, GATED[g], 'gate-' + g)
    try {
      const res = await runScan({ ...tok, regions }, chKey)
      // Before the gate: the count, the split and three in full. Nothing else.
      return json({ ok: true, live: true, from: res.from, to: res.to, total: res.total, counts: res.counts, shown: pick(res.all, 3), token: next, more: preview(tok.brief).more })
    } catch (e) {
      console.error('[api/moments] scan failed: ' + String((e as Error).message).slice(0, 60))
      return fail(503, 'The Companies House register did not answer just now. Please try again in a minute.', 'ch')
    }
  }

  if (step === 'unlock') {
    const email = clean(body.email, 254).toLowerCase(), name = clean(body.name, 80)
    if (!name) return fail(400, 'Please add your name.', 'name')
    if (!EMAIL.test(email)) return fail(400, 'Please check the email address.', 'email')
    // Each sign-up sends an email from ahaan@rheoai.co.in: capped per visitor and per day, so it cannot be used to spam.
    const gm = await gate(req, 'mail')
    if (gm !== 'ok') return fail(gm === 'down' ? 503 : 429, GATED[gm], 'gate-' + gm)
    const regions = Array.isArray(tok.regions) ? tok.regions : []
    let res: Awaited<ReturnType<typeof scan>> | null = null
    const live = tok.brief.b2b !== 'no' && !(tok as { outside?: boolean }).outside && tok.brief.moments.some((m: { type: string }) => LIVE_MOMENTS.includes(m.type))
    if (live && tok.brief.industries.length && (await gate(req, 'scan')) === 'ok') { try { res = await runScan({ ...tok, regions }, chKey) } catch { res = null } }
    let campaign = null
    const g = await gate(req, 'ai')   // refused: the result still shows, without the AI-written campaign
    if (g === 'ok') try {
      const target = res && res.all.length ? pick(res.all, 1)[0] : null
      const p = campPrompt(tok.brief, target)
      const shaped = campShape(await ask(key, model, p.system, p.user + '\nTypical deal size: ' + (tok.deal || 'not sure'), campSchema(), 2000))
      campaign = shaped ? { ...shaped, target: target ? target.number : '' } : null
    } catch (e) {
      console.error('[api/moments] campaign failed: ' + (e instanceof Anthropic.APIError ? 'api' + (e.status || '') : 'parse'))
    }
    const companies = res ? res.all.slice(0, 200) : []
    const result = { domain: tok.domain, brief: tok.brief, regions, deal: tok.deal || 'not sure', from: res ? res.from : '', to: res ? res.to : '',
      total: res ? res.total : 0, counts: res ? res.counts : [], companies, campaign, guarantee: GUARANTEE }

    // RD-18 saves the sign-up and emails the full result (Loops for the Monday update comes with Phase 2).
    let emailed = false
    const target = process.env.OPTIN_WEBHOOK_URL, okey = process.env.OPTIN_WEBHOOK_KEY
    if (target && okey) {
      const u = (body.utm && typeof body.utm === 'object' && !Array.isArray(body.utm)) ? body.utm as Record<string, unknown> : {}
      const utm: Record<string, string> = Object.fromEntries(SOURCE_KEYS.map(k => [k, clean(u[k], 120)]).filter(([, v]) => v))
      utm.name = name; utm.site = tok.domain
      if (body.nurture === true) utm.nurture = 'yes'
      try {
        const r = await fetch(target, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Optin-Key': okey },
          body: JSON.stringify({ email, tool: 'buying-moments', utm, scan: result, test: process.env.FORECAST_FORCE_TEST === '1', ts: new Date().toISOString() }),
          signal: AbortSignal.timeout(15_000), cache: 'no-store' })
        const j = await r.json().catch(() => null) as { ok?: unknown } | null
        emailed = r.ok && !!j && j.ok === true
      } catch { emailed = false }
      if (!emailed) console.error('[api/moments] intake did not confirm')
    }
    return json({ ok: true, emailed, ...result })
  }
  return fail(400, 'Bad request.')
}
