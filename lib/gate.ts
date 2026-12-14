import { createHmac } from 'node:crypto'
import type { NextRequest } from 'next/server'

/**
 * Shared daily caps for the site's forms and tools (security audit, 14 Dec 2026): n8n RD-21 keeps one count for every
 * Vercel server. Each visitor is counted by an HMAC of their IP and the day, never by the address itself.
 * 'mail' = sign-ups that make ahaan@rheoai.co.in send an email (5 a visitor, 200 a day); 'ai' and 'scan' for the AI tools.
 */
export type GateKind = 'ai' | 'scan' | 'mail'
export type GateResult = 'ok' | 'who' | 'all' | 'down'

export async function gate(req: NextRequest, kind: GateKind): Promise<GateResult> {
  const url = process.env.GATE_URL, key = process.env.GATE_KEY
  if (!url || !key) return 'down'
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)
  const who = createHmac('sha256', key).update(ip + '|' + day).digest('hex').slice(0, 32)
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Gate-Key': key }, body: JSON.stringify({ kind, who }), signal: AbortSignal.timeout(4000), cache: 'no-store' })
    const j = await r.json().catch(() => null) as { ok?: boolean; why?: string } | null
    if (r.ok && j && j.ok === true) return 'ok'
    return j && (j.why === 'who' || j.why === 'all') ? j.why : 'down'
  } catch { return 'down' }
}

// Requests from our own pages only (a browser always sends Origin on a POST).
export const ownOrigin = (req: NextRequest) => /^(https:\/\/(www\.)?rheoai\.co\.in|http:\/\/localhost(:\d+)?)$/i.test(req.headers.get('origin') || '')

export const GATE_MESSAGE = 'You have sent this form several times today. Please try again tomorrow, or write to ahaan@rheoai.co.in.'
