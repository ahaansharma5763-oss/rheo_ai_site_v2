import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { normDomain } from '../email-check/evaluate.mjs'
import { resolveMx } from 'node:dns/promises'
import { readSite, readPage } from './site.mjs'
import { schema as briefSchema, prompt as briefPrompt, shape as briefShape, preview, LIVE_MOMENTS } from './brief.mjs'
import { scan, pick, near, REGIONS } from './scan.mjs'
import { places, placeName } from './places.mjs'
import { freeMail, phone as normPhone } from './lead.mjs'
import { schema as worldSchema, prompt as worldPrompt, results, check, TOOL } from './world.mjs'
import { schema as campSchema, prompt as campPrompt, shape as campShape, GUARANTEE } from './campaign.mjs'
import { sign, verify } from './token.mjs'
import { gate } from '@/lib/gate'
import { guard } from './guard.mjs'

/**
 * Buying Moments report (funnel session, 14 Dec 2026; worldwide, with the details step before the report, 15 Dec, Ahaan:
 * "I wanted to cover the entire globe", "after the report is ready to be generated ... we ask them for these things").
 * /tools/buying-moments posts two steps:
 *   read   { website }                                 homepage (site.mjs) -> Claude -> the brief, shown for correction
 *   report { token, places, city, deal, sells, buyers,
 *            name, email, phone, company, nurture, utm } nothing is built before this. Work email only. Then: a web search for
 *            companies with a dated public reason (world.mjs, every source re-opened here), the UK register when the UK is
 *            picked, the campaign, and RD-18 emails the whole report.
 * Nothing is stored here: a signed token carries the read between steps.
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
const REST = 'The report is not available right now. Ask for your free list instead and a person reads your site.'

const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (status: number, message: string, why = '') => json({ ok: false, message, why }, status)
const clean = (v: unknown, n: number) => typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : ''

type Found = Awaited<ReturnType<typeof check>>
type Urls = Map<string, { title: string }>
async function call(key: string, model: string, system: string, user: string, schema: object, maxTokens: number, opts: { ms?: number; tools?: object[] } = {}) {
  const client = new Anthropic({ apiKey: key, maxRetries: opts.ms ? 0 : 1, timeout: opts.ms || 40_000 })
  const res = await client.messages.create({
    model, max_tokens: maxTokens,
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: user }],
    ...(opts.tools ? { tools: opts.tools } : {}),
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
  } as unknown as Anthropic.MessageCreateParamsNonStreaming)
  if (res.stop_reason !== 'end_turn') throw new Error('stop ' + res.stop_reason)
  const text = res.content.filter(b => b.type === 'text').map(b => (b as { text: string }).text).join('')
  return { out: JSON.parse(text), urls: results(res.content) as Urls, usage: res.usage }
}

// The web search: companies with a dated, public reason to buy, each source opened again by us before it is shown.
async function findWorld(key: string, model: string, brief: ReturnType<typeof briefShape>, codes: string[], city: string, own: string): Promise<Found> {
  if (model === 'stub' && process.env.NODE_ENV !== 'production') {
    const day = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10), where = placeName(codes[0])
    return [['Example Clinic Group', 'Opened a second clinic in the city centre.', 12], ['Sample Logistics', 'Moved into a larger warehouse.', 31], ['Placeholder Foods', 'Said it is hiring 40 people for a new site.', 64]].map(([company, event, n]) =>
      ({ company: company + ' (stand-in)', place: (city ? city + ', ' : '') + where.replace(/^the /, ''), event: String(event), date: day(Number(n)), why: 'A new site needs suppliers from its first day.', unopened: n === 64, url: 'https://example.com/' + n, source: 'example.com' }))
  }
  const p = worldPrompt(brief, codes, city)
  const r = await call(key, model, p.system, p.user, worldSchema(), 6000, { ms: 32_000, tools: [TOOL] })
  const list = await check(r.out, r.urls, own, { open: (u: string) => readPage(u) })
  const u = r.usage as { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null; server_tool_use?: { web_search_requests?: number } | null }
  console.log('[api/moments] search: ' + JSON.stringify({ searches: u.server_tool_use?.web_search_requests || 0, in: u.input_tokens, cacheWrite: u.cache_creation_input_tokens || 0, cacheRead: u.cache_read_input_tokens || 0, out: u.output_tokens, named: r.out?.found?.length || 0, kept: list.length }))
  return list
}

async function ask(key: string, model: string, system: string, user: string, schema: object, maxTokens: number, ms = 0) {
  // Local test only: MOMENTS_MODEL=stub returns a fixed answer, so the page can be tried before the capped key exists.
  if (model === 'stub' && process.env.NODE_ENV !== 'production') {
    const isBrief = 'industries' in ((schema as { properties?: object }).properties || {})
    return isBrief
      ? { readable: true, b2b: 'yes', company: 'Acme Cleaning', country: 'GB', sells: 'Commercial cleaning for offices (stand-in read for local testing)', buyers: 'Professional firms with offices of 10 to 200 staff',
          proof: [], industries: [{ name: 'Law firms', why: 'Client rooms must look right every day', codes: ['69101', '69102'] }, { name: 'Accountants', why: 'Busy offices with client visits', codes: ['69201', '69202', '69203'] }],
          size: '10 to 200 staff', titles: [{ title: 'Office Manager', why: 'Runs the office and its suppliers' }, { title: 'Practice Manager', why: 'Signs supplier contracts' }],
          moments: [{ type: 'new_company', why: 'A new firm sets up suppliers in its first months' }, { type: 'moved_office', why: 'A new office needs a cleaner from day one' }], uk_buyers: 'yes' }
      : { angle: 'A new firm wants its office right before clients arrive (stand-in campaign).', touches: [{ when: 'Day 1', point: 'Offer a first clean before they open' }, { when: 'Day 4', point: 'A short note on how we work with small firms' }, { when: 'Day 9', point: 'Ask who looks after the office' }],
          email: { subject: 'your new office', body: 'Hi,\n\nWe saw you registered recently. When your office opens, we can give it a first clean free so it is ready for clients.\n\nWho looks after the office for you?\n\nBest,' } }
  }
  return (await call(key, model, system, user, schema, maxTokens, ms ? { ms } : {})).out
}

const GATED: Record<string, string> = {
  who: 'You have built several reports today. Please try again tomorrow, or ask for your free list.',
  all: 'The tool has reached its limit for today. Please try again tomorrow, or ask for your free list.',
  down: 'The report is not available right now. Ask for your free list instead and a person reads your site.',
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

// A work address needs a mail server. A lookup that fails for another reason lets the visitor through.
async function hasMail(domain: string) {
  try { return (await resolveMx(domain)).some(m => m.exchange) }
  catch (e) { return !['ENOTFOUND', 'ENODATA'].includes(String((e as { code?: string }).code)) }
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
  if (!/^(https:\/\/(www\.)?rheoai\.co\.in|http:\/\/localhost(:\d+)?)$/i.test(origin)) return fail(403, 'Not allowed.')   // own site only (audit, 14 Dec)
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
      if (limited(req)) return fail(429, 'You have tried a few websites in a short time. Please try again in an hour, or ask for your free list.', 'limit')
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

  if (step !== 'report') return fail(400, 'Please reload the page and start again.')
  const began = Date.now(), left = () => 57_000 - (Date.now() - began)
  const tok = verify(body.token, secret) as { domain: string; brief: ReturnType<typeof briefShape> } | null
  if (!tok) return fail(400, 'This page has been open for a while, so your answers have expired. Please start again.', 'token')

  // 1. Who is asking. Checked before anything is spent: work email only, with a mail server behind it.
  const name = guard(clean(body.name, 80), 80).replace(/[^\p{L}\p{M}' .-]/gu, '').trim()
  const email = clean(body.email, 254).toLowerCase(), tel = normPhone(clean(body.phone, 40)), company = guard(clean(body.company, 80), 80)
  if (!name) return fail(400, 'Please add your name.', 'name')
  if (!EMAIL.test(email)) return fail(400, 'Please check the email address.', 'email')
  if (freeMail(email)) return fail(400, 'Please use your work email, at your company\u2019s own address.', 'email')
  if (!tel) return fail(400, 'Please check the phone number, with its country code.', 'phone')
  if (!(await hasMail(email.split('@')[1]))) return fail(400, 'That email address cannot receive mail. Please check it.', 'email')

  // 2. What they sell and where. The visitor may correct what we read; corrections get the same filter as AI text, and an
  // edited report never sends on its own (security audit, 14 Dec).
  const sells = guard(clean(body.sells, 200), 200), buyers = guard(clean(body.buyers, 200), 200), edited = !!(sells || buyers)
  const brief = { ...tok.brief, ...(sells ? { sells } : {}), ...(buyers ? { buyers } : {}) }
  if (brief.b2b === 'no' && !edited) return fail(422, 'This tool is for businesses that sell to other businesses.', 'consumer')
  const codes = places(body.places), city = guard(clean(body.city, 60), 60).replace(/[^\p{L}\p{M}\p{N}' .,-]/gu, '').trim()
  if (!codes.length) return fail(400, 'Please pick at least one country.', 'places')
  const deal = DEALS.includes(String(body.deal)) ? String(body.deal) : 'not sure'

  // Each sign-up sends an email from ahaan@rheoai.co.in: capped per visitor and per day, so it cannot be used to spam.
  const gm = await gate(req, 'mail')
  if (gm !== 'ok') return fail(gm === 'down' ? 503 : 429, GATED[gm], 'gate-' + gm)
  const ga = await gate(req, 'ai')
  if (ga !== 'ok') return fail(ga === 'down' ? 503 : 429, GATED[ga], 'gate-' + ga)

  // 3. Build it. The function may run 60 seconds: search 32 at most, source checks 6, campaign 11, email 8.
  const region = Object.keys(REGIONS).filter(r => r.toLowerCase() === city.toLowerCase())
  const register = codes.includes('GB') && brief.industries.length > 0 && brief.moments.some((m: { type: string }) => LIVE_MOMENTS.includes(m.type))
  let searched = true
  const [signals, res] = await Promise.all([
    findWorld(key, model, brief, codes, city, tok.domain).catch(e => {
      searched = false
      console.error('[api/moments] search failed: ' + (e instanceof Anthropic.APIError ? 'api' + (e.status || '') : String((e as Error).message).slice(0, 40)))
      return [] as Found
    }),
    register ? gate(req, 'scan').then(g => g === 'ok' ? runScan({ domain: tok.domain, brief, regions: region }, chKey) : null).then(r => r && city && !region.length ? near(r, city) : r).catch(() => null) : null,
  ])
  let campaign = null
  if (left() > 12_000) try {
    const target = signals[0] || (res && res.all.length ? pick(res.all, 1)[0] : null)
    const p = campPrompt(brief, target)
    campaign = campShape(await ask(key, model, p.system, p.user + '\nTypical deal size: ' + deal, campSchema(), 2000, Math.min(14_000, left() - 9_000)))
    if (campaign) campaign = { ...campaign, target: signals[0] ? signals[0].company : target ? String((target as { name?: string }).name || '') : '' }
  } catch (e) {
    console.error('[api/moments] campaign failed: ' + (e instanceof Anthropic.APIError ? 'api' + (e.status || '') : 'parse'))
  }
  const listed = res && res.total > 0 ? res : null
  const result = { domain: tok.domain, edited, brief, places: codes, city, where: codes.map(placeName).join(' and '), searched, signals,
    regions: region, deal, from: listed ? listed.from : '', to: listed ? listed.to : '', total: listed ? listed.total : 0, counts: listed ? listed.counts : [],
    companies: listed ? listed.all.slice(0, 200) : [], campaign, guarantee: GUARANTEE }

  // 4. RD-18 saves the sign-up and emails the report.
  let emailed = false
  const target = process.env.OPTIN_WEBHOOK_URL, okey = process.env.OPTIN_WEBHOOK_KEY
  if (target && okey) {
    const u = (body.utm && typeof body.utm === 'object' && !Array.isArray(body.utm)) ? body.utm as Record<string, unknown> : {}
    const utm: Record<string, string> = Object.fromEntries(SOURCE_KEYS.map(k => [k, clean(u[k], 120)]).filter(([, v]) => v))
    utm.name = name; utm.site = tok.domain; utm.phone = tel
    if (company) utm.company = company
    if (body.nurture === true) utm.nurture = 'yes'
    try {
      const r = await fetch(target, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Optin-Key': okey },
        body: JSON.stringify({ email, tool: 'buying-moments', utm, scan: result, test: process.env.FORECAST_FORCE_TEST === '1', ts: new Date().toISOString() }),
        signal: AbortSignal.timeout(Math.max(8_000, Math.min(15_000, left()))), cache: 'no-store' })
      const j = await r.json().catch(() => null) as { ok?: unknown } | null
      emailed = r.ok && !!j && j.ok === true
    } catch { emailed = false }
    if (!emailed) console.error('[api/moments] intake did not confirm')
  }
  return json({ ok: true, emailed, ...result })
}
