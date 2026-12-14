// A signed token carries the read (domain and brief) from step to step, so nothing is stored on our side and the
// later steps never call the model for the brief again. HMAC-SHA256 with MOMENTS_SECRET; valid 2 hours.
import { createHmac, timingSafeEqual } from 'node:crypto'

const b64 = b => Buffer.from(b).toString('base64url')
export function sign(data, secret, now = Date.now()) {
  const body = b64(JSON.stringify({ ...data, at: now }))
  return body + '.' + b64(createHmac('sha256', secret).update(body).digest())
}
export function verify(token, secret, now = Date.now(), maxAge = 2 * 3_600_000) {
  if (typeof token !== 'string' || token.length > 12_000 || !secret) return null
  const [body, mac] = token.split('.')
  if (!body || !mac) return null
  const want = createHmac('sha256', secret).update(body).digest()
  const got = Buffer.from(mac, 'base64url')
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null
  try {
    const d = JSON.parse(Buffer.from(body, 'base64url').toString())
    return d && typeof d.at === 'number' && now - d.at <= maxAge && d.at <= now + 60_000 ? d : null
  } catch { return null }
}
