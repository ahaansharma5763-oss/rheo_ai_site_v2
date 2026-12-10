// Cold email safety check (funnel audit fix 4, 2026-12-10). Pure rules: DNS answers in, plain verdict out.
// Shared by route.ts (the site) and evaluate.test.mjs (node). The short codes go with an "email me the fix list"
// request to n8n RD-18, which writes the fix steps from the codes (rd18-nodes.js, tool email-check), never from page text.
// Blocklists are not read here: the free Spamhaus lists refuse cloud resolvers and need a paid feed for commercial use,
// so a person checks them for the emailed fix list.

export const DKIM_SELECTORS = ['google', 'selector1', 'selector2', 'k1', 'k2', 's1', 's2', 'default', 'dkim', 'mail', 'zoho', 'zmail', 'mandrill', 'smtp']

export function normDomain(v) {
  let d = String(v == null ? '' : v).trim().toLowerCase()
  d = d.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:\s]/)[0].replace(/\.$/, '')
  if (d.includes('@')) d = d.split('@').pop()
  return /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d) ? d : ''
}

const join = (rec) => (Array.isArray(rec) ? rec.join('') : String(rec || '')).trim()

function provider(mx) {
  const h = mx.map(m => String(m.exchange || '').toLowerCase()).join(' ')
  if (/google\.com|googlemail\.com/.test(h)) return 'Google Workspace'
  if (/outlook\.com|protection\.outlook/.test(h)) return 'Microsoft 365'
  if (/zoho\./.test(h)) return 'Zoho Mail'
  if (/secureserver\.net/.test(h)) return 'GoDaddy'
  if (/hostinger/.test(h)) return 'Hostinger'
  return ''
}

// a: { txt: string[][] | null, dmarc: string[][] | null, mx: {exchange, priority}[] | null, dkim: {selector: boolean} | null }
// null means the lookup failed (not "no record").
export function evaluate(a) {
  const checks = []
  const codes = {}
  // SPF
  if (a.txt == null) { codes.spf = 'error'; checks.push({ k: 'spf', label: 'SPF', status: 'unknown', line: 'We could not read your SPF record just now. Try again in a minute.' }) }
  else {
    const spf = a.txt.map(join).filter(t => /^v=spf1(\s|$)/i.test(t))
    if (!spf.length) { codes.spf = 'missing'; checks.push({ k: 'spf', label: 'SPF', status: 'fix', line: 'No SPF record. Receiving servers cannot tell which servers may send email for your domain.' }) }
    else if (spf.length > 1) { codes.spf = 'multiple'; checks.push({ k: 'spf', label: 'SPF', status: 'fix', line: 'Two or more SPF records. Receiving servers treat that as an error, so SPF fails for every email.' }) }
    else {
      const all = (spf[0].match(/\s([+~?-]?)all\b/i) || [])[1]
      if (all === '-' || all === '~') { codes.spf = all === '-' ? 'strict' : 'soft'; checks.push({ k: 'spf', label: 'SPF', status: 'pass', line: 'One SPF record, and it tells receiving servers what to do with email from anywhere else.' }) }
      else if (all === undefined && /\sredirect=/i.test(spf[0])) { codes.spf = 'redirect'; checks.push({ k: 'spf', label: 'SPF', status: 'note', line: 'Your SPF record points to another domain\u2019s record, so we cannot judge it here.' }) }
      else if (all === '+' || all === '') { codes.spf = 'open'; checks.push({ k: 'spf', label: 'SPF', status: 'fix', line: 'Your SPF record allows any server to send as your domain, which makes it easy to fake.' }) }
      else { codes.spf = 'neutral'; checks.push({ k: 'spf', label: 'SPF', status: 'improve', line: 'Your SPF record does not say what to do with email from other servers, so it protects little.' }) }
    }
  }
  // DMARC
  if (a.dmarc == null) { codes.dmarc = 'error'; checks.push({ k: 'dmarc', label: 'DMARC', status: 'unknown', line: 'We could not read your DMARC record just now. Try again in a minute.' }) }
  else {
    const dm = a.dmarc.map(join).filter(t => /^v=DMARC1/i.test(t))
    if (!dm.length) { codes.dmarc = 'missing'; checks.push({ k: 'dmarc', label: 'DMARC', status: 'fix', line: 'No DMARC record. Google and Yahoo require one from anyone who sends to their users in bulk, and without it your domain is easier to fake.' }) }
    else if (dm.length > 1) { codes.dmarc = 'multiple'; checks.push({ k: 'dmarc', label: 'DMARC', status: 'fix', line: 'More than one DMARC record, so receiving servers ignore them all.' }) }
    else {
      const p = ((dm[0].match(/(?:^|;)\s*p=\s*([a-z]+)/i) || [])[1] || '').toLowerCase()
      if (p === 'reject' || p === 'quarantine') { codes.dmarc = p; checks.push({ k: 'dmarc', label: 'DMARC', status: 'pass', line: 'DMARC is set to ' + p + ', so email that fails the checks is stopped or sent to spam.' }) }
      else if (p === 'none') { codes.dmarc = 'none'; checks.push({ k: 'dmarc', label: 'DMARC', status: 'improve', line: 'DMARC is in monitoring mode (p=none). It can report fakes if a report address is set, but it does not stop them.' }) }
      else { codes.dmarc = 'invalid'; checks.push({ k: 'dmarc', label: 'DMARC', status: 'fix', line: 'Your DMARC record has no valid policy, so receiving servers ignore it.' }) }
    }
  }
  // DKIM
  if (a.dkim == null) { codes.dkim = 'error'; checks.push({ k: 'dkim', label: 'DKIM', status: 'unknown', line: 'We could not look for DKIM just now. Try again in a minute.' }) }
  else {
    const found = Object.keys(a.dkim).filter(s => a.dkim[s])
    if (found.length) { codes.dkim = 'found'; checks.push({ k: 'dkim', label: 'DKIM', status: 'pass', line: 'DKIM signing key found (' + found.slice(0, 2).join(', ') + '), so your email can be signed.' }) }
    else { codes.dkim = 'unknown'; checks.push({ k: 'dkim', label: 'DKIM', status: 'improve', line: 'We found no DKIM key under the usual names. It may use a name we cannot guess: your email provider can confirm it.' }) }
  }
  // MX
  if (a.mx == null) { codes.mx = 'error'; checks.push({ k: 'mx', label: 'MX', status: 'unknown', line: 'We could not read your MX records just now. Try again in a minute.' }) }
  else {
    const real = a.mx.filter(m => m.exchange && m.exchange !== '.')
    const prov = provider(real)
    if (!a.mx.length) { codes.mx = 'missing'; checks.push({ k: 'mx', label: 'MX', status: 'fix', line: 'No MX records, so email and replies may not reach your domain.' }) }
    else if (!real.length) { codes.mx = 'null'; checks.push({ k: 'mx', label: 'MX', status: 'fix', line: 'Your MX record says this domain accepts no email, so replies cannot reach it.' }) }
    else { codes.mx = 'ok'; const hosts = real.map(m => String(m.exchange).toLowerCase()).join(' '); const mxp = { 'Google Workspace': 'google', 'Microsoft 365': 'microsoft', 'Zoho Mail': /zoho\.in\b/.test(hosts) ? 'zohoin' : /zoho\.eu\b/.test(hosts) ? 'zohoeu' : 'zoho', GoDaddy: 'godaddy', Hostinger: 'hostinger' }[prov]; if (mxp) codes.mxp = mxp; checks.push({ k: 'mx', label: 'MX', status: 'pass', line: 'Your domain receives email' + (prov ? ' through ' + prov : '') + '.' }) }
  }
  const has = s => checks.some(c => c.status === s)
  const level = has('fix') ? 'fix' : has('unknown') ? 'unknown' : (has('improve') || has('note')) ? 'improve' : 'good'   // note: valid but not judged here (SPF redirect)
  const heading = { fix: 'Fix these to protect your own email.', improve: 'Mostly in place. A few things to tighten.', good: 'Your domain’s email records look healthy.', unknown: 'We could not finish the check. Try again in a minute.' }[level]
  const code = 'level=' + level + '; ' + ['spf', 'dmarc', 'dkim', 'mx', 'mxp'].filter(k => codes[k]).map(k => k + '=' + codes[k]).join('; ')
  return { level, heading, checks, codes, code }
}
