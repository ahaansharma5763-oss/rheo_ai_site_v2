// "Your market in 60 seconds" (funnel audit fix 3, 2026-12-10): read a visitor's homepage safely.
// Only public hosts (every redirect re-checked against private and reserved addresses), https then http, 8 s, 400 KB,
// HTML only. Returns plain text (title, description, headings, paragraphs, list items), capped at 18,000 characters.
// The text is untrusted: route.ts hands it to the model as data, never as instructions.
import { lookup } from 'node:dns/promises'
import net from 'node:net'

export const MAX_BYTES = 400_000
export const MAX_TEXT = 18_000

export function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) || a >= 224 || (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0)
  }
  const x = ip.toLowerCase()
  if (x.startsWith('::ffff:')) return privateIp(x.slice(7))
  return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('ff') || x.startsWith('64:ff9b:')   // NAT64 too (audit)
}

async function publicHost(host) {
  if (net.isIP(host)) return false
  try {
    const all = await lookup(host, { all: true })
    return all.length > 0 && all.every(r => !privateIp(r.address))
  } catch { return false }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: '...' }
export function htmlText(html) {
  let h = String(html || '')
  const title = (h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''
  const desc = (h.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || h.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i) || [])[1] || ''
  h = h.replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  const parts = []
  const re = /<(h1|h2|h3|h4|p|li|td|th|blockquote|figcaption|dt|dd|a|button|span|div)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let m
  while ((m = re.exec(h))) {
    const t = m[2].replace(/<[^>]+>/g, ' ')
    if (t.trim()) parts.push(t)
  }
  const dec = s => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e[1].toLowerCase() === 'x' ? e.slice(2) : e.slice(1), e[1].toLowerCase() === 'x' ? 16 : 10) || 32) : (ENT[e.toLowerCase()] ?? ' '))
  const seen = new Set(), out = []
  for (const p of [title, desc, ...parts]) {
    const t = dec(p).replace(/\s+/g, ' ').trim()
    if (t.length < 3 || seen.has(t)) continue
    seen.add(t); out.push(t)
  }
  return out.join('\n').slice(0, MAX_TEXT)
}

// Open one public page (15 Dec 2026): the source of a company in the worldwide report. Same host, port and redirect checks
// as readSite; returns the page's plain text (up to 1.5 MB read), or '' when it cannot be read.
export async function readPage(start, { fetchImpl = fetch, ms = 6000 } = {}) {
  const signal = AbortSignal.timeout(ms)
  let url = start
  for (let hop = 0; hop < 4; hop++) {
    const u = new URL(url)
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port)) || !(await publicHost(u.hostname))) return ''
    const res = await fetchImpl(url, { redirect: 'manual', signal, headers: { 'User-Agent': 'RheoAI-SourceCheck/1.0 (+https://rheoai.co.in/tools/buying-moments)', Accept: 'text/html' } })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { url = new URL(res.headers.get('location'), url).toString(); continue }
    if (!res.ok || !/text\/html|application\/xhtml/i.test(res.headers.get('content-type') || '')) return ''
    const reader = res.body.getReader(), chunks = []; let n = 0
    while (true) { const { done, value } = await reader.read(); if (done) break; n += value.length; chunks.push(value); if (n > 1_500_000) { try { reader.cancel() } catch {} break } }
    return Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&(?:#39|#x27|rsquo|apos);/gi, "'").replace(/&amp;/gi, '&').replace(/&nbsp;/gi, ' ')
  }
  return ''
}

export async function readSite(domain, fetchImpl = fetch) {
  let url = 'https://' + domain + '/'
  for (let hop = 0; hop < 4; hop++) {
    const u0 = new URL(url), host = u0.hostname
    if (!/^https?:$/.test(u0.protocol) || (u0.port && !['80', '443'].includes(u0.port))) return { ok: false, why: 'host' }   // web ports only (audit, 14 Dec)
    if (!(await publicHost(host))) return { ok: false, why: 'host' }
    let res
    try {
      res = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'RheoAI-MarketRead/1.0 (+https://rheoai.co.in/tools/your-market)', Accept: 'text/html' } })
    } catch {
      if (hop === 0 && url.startsWith('https://')) { url = 'http://' + domain + '/'; continue }
      return { ok: false, why: 'fetch' }
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = new URL(res.headers.get('location'), url).toString()
      if (!/^https?:/.test(url)) return { ok: false, why: 'redirect' }
      continue
    }
    if (!res.ok) return { ok: false, why: 'status' }
    if (!/text\/html|application\/xhtml/i.test(res.headers.get('content-type') || '')) return { ok: false, why: 'type' }
    const reader = res.body.getReader(); const chunks = []; let n = 0
    while (true) { const { done, value } = await reader.read(); if (done) break; n += value.length; chunks.push(value); if (n > MAX_BYTES) { try { reader.cancel() } catch {} break } }
    const text = htmlText(Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8'))
    return text.length < 200 ? { ok: false, why: 'thin', text } : { ok: true, text, finalUrl: url }
  }
  return { ok: false, why: 'redirects' }
}
