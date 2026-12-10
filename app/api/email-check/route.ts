import { NextRequest, NextResponse } from 'next/server'
import { Resolver } from 'node:dns/promises'
import { evaluate, normDomain, DKIM_SELECTORS } from './evaluate.mjs'

/**
 * Cold email safety check (funnel audit fix 4, 2026-12-10): /tools/email-safety-check posts a domain; this reads its
 * public DNS (SPF, DMARC, DKIM on common selectors, MX) and returns a plain verdict. Read-only, public records only,
 * nothing stored or forwarded. Every lookup is bounded (about 2.5 s, 2 tries); a failed lookup is reported as
 * "could not read", never as a fault in their setup.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NOT_FOUND = new Set(['ENOTFOUND', 'ENODATA', 'ENODOMAIN', 'NXDOMAIN'])

async function txt(r: Resolver, name: string): Promise<string[][] | null> {
  try { return await r.resolveTxt(name) } catch (e) { return NOT_FOUND.has((e as { code?: string }).code || '') ? [] : null }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {}
  try {
    const raw = await req.text()
    if (raw.length > 1_000) return NextResponse.json({ ok: false, message: 'Too long.' }, { status: 400 })
    body = JSON.parse(raw) || {}
  } catch {
    return NextResponse.json({ ok: false, message: 'Bad request.' }, { status: 400 })
  }
  const domain = normDomain(body.domain)
  if (!domain) return NextResponse.json({ ok: false, message: 'Please enter a domain, like yourcompany.com.' }, { status: 400 })

  const r = new Resolver({ timeout: 2500, tries: 2 })
  r.setServers(['1.1.1.1', '8.8.8.8'])
  const [root, dmarc, mx, keys] = await Promise.all([
    txt(r, domain),
    txt(r, '_dmarc.' + domain),
    r.resolveMx(domain).catch((e: { code?: string }) => (NOT_FOUND.has(e.code || '') ? [] : null)),
    Promise.all(DKIM_SELECTORS.map(async (s: string) => {
      const t = await txt(r, s + '._domainkey.' + domain)
      return [s, t == null ? null : t.some(x => /(^|;)\s*p=[A-Za-z0-9+/]/.test(x.join('')))] as const
    })),
  ])
  const dkim = keys.some(([, v]) => v === null) && !keys.some(([, v]) => v) ? null : Object.fromEntries(keys.map(([s, v]) => [s, !!v]))
  const out = evaluate({ txt: root, dmarc, mx, dkim })
  return NextResponse.json({ ok: true, domain, ...out }, { headers: { 'Cache-Control': 'no-store' } })
}
