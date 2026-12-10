// node app/api/email-check/evaluate.test.mjs  (funnel audit fix 4, 2026-12-10)
import { evaluate, normDomain } from './evaluate.mjs'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const good = { txt: [['v=spf1 include:_spf.google.com ~all'], ['google-site-verification=x']], dmarc: [['v=DMARC1; p=quarantine; rua=mailto:d@x.com']],
  mx: [{ exchange: 'aspmx.l.google.com', priority: 1 }], dkim: { google: true, selector1: false } }
const st = (r, k) => r.checks.find(c => c.k === k).status

let r = evaluate(good)
ok(r.level === 'good' && r.checks.every(c => c.status === 'pass'), 'healthy domain')
ok(r.code === 'level=good; spf=soft; dmarc=quarantine; dkim=found; mx=ok; mxp=google', 'code ' + r.code)
ok(r.checks.find(c => c.k === 'mx').line.includes('Google Workspace'), 'provider named')
// SPF
ok(st(evaluate({ ...good, txt: [['google-site-verification=x']] }), 'spf') === 'fix' && evaluate({ ...good, txt: [] }).codes.spf === 'missing', 'no SPF')
ok(evaluate({ ...good, txt: [['v=spf1 a ~all'], ['v=spf1 mx -all']] }).codes.spf === 'multiple', 'two SPF records')
ok(evaluate({ ...good, txt: [['v=spf1 +all']] }).codes.spf === 'open' && evaluate({ ...good, txt: [['v=spf1 include:x.com all']] }).codes.spf === 'open', '+all and bare all are open')
ok(evaluate({ ...good, txt: [['v=spf1 include:x.com']] }).codes.spf === 'neutral', 'no all mechanism is neutral (RFC 7208 default)')
ok(evaluate({ ...good, txt: [['v=spf1 include:x.com ?all']] }).codes.spf === 'neutral', '?all neutral')
ok(evaluate({ ...good, txt: [['v=spf1 include:_spf.google.com', ' -all']] }).codes.spf === 'strict', 'split TXT chunks are joined')
ok(evaluate({ ...good, txt: [['v=spf10 -all']] }).codes.spf === 'missing', 'v=spf10 is not SPF')
// DMARC
ok(evaluate({ ...good, dmarc: [] }).codes.dmarc === 'missing', 'no DMARC')
let n = evaluate({ ...good, dmarc: [['v=DMARC1; p=none; rua=mailto:x@y.z']] })
ok(n.codes.dmarc === 'none' && n.level === 'improve', 'p=none improve')
ok(evaluate({ ...good, dmarc: [['v=DMARC1; P=Reject']] }).codes.dmarc === 'reject', 'case-insensitive policy')
ok(evaluate({ ...good, dmarc: [['v=DMARC1; sp=reject']] }).codes.dmarc === 'invalid', 'sp is not p')
ok(evaluate({ ...good, dmarc: [['v=DMARC1; p=none'], ['v=DMARC1; p=reject']] }).codes.dmarc === 'multiple', 'two DMARC')
// DKIM
ok(evaluate({ ...good, dkim: { google: false } }).codes.dkim === 'unknown' && st(evaluate({ ...good, dkim: {} }), 'dkim') === 'improve', 'no DKIM found is improve, not fix')
// MX
ok(evaluate({ ...good, mx: [] }).codes.mx === 'missing' && evaluate({ ...good, mx: [{ exchange: '.', priority: 0 }] }).codes.mx === 'null', 'MX missing and null')
ok(evaluate({ ...good, mx: [{ exchange: 'mx1.example.net', priority: 10 }] }).code.endsWith('mx=ok'), 'unknown provider, no mxp')
ok(evaluate({ ...good, mx: [{ exchange: 'mx.zoho.in', priority: 10 }] }).codes.mxp === 'zohoin' && evaluate({ ...good, mx: [{ exchange: 'mx.zoho.eu', priority: 10 }] }).codes.mxp === 'zohoeu' && evaluate({ ...good, mx: [{ exchange: 'mx.zoho.com', priority: 10 }] }).codes.mxp === 'zoho', 'Zoho data centre from the MX host')
ok(evaluate({ ...good, txt: [['v=spf1 redirect=_spf.example.com']] }).codes.spf === 'redirect' && evaluate({ ...good, txt: [['v=spf1 redirect=_spf.example.com']] }).level === 'improve' && st(evaluate({ ...good, txt: [['v=spf1 redirect=_spf.example.com']] }), 'spf') === 'note', 'redirect is noted, not judged, and not a failed check')
ok(evaluate({ ...good, txt: [] }).heading === 'Fix these to protect your own email.', 'fix heading')
// lookups that failed
r = evaluate({ ...good, dmarc: null })
ok(r.level === 'unknown' && r.codes.dmarc === 'error', 'failed lookup is unknown, never a fix')
ok(evaluate({ ...good, dmarc: null, txt: [] }).level === 'fix', 'a real fix outranks a failed lookup')
// wording
const all = [good, { txt: [], dmarc: [], mx: [], dkim: {} }, { txt: null, dmarc: null, mx: null, dkim: null }].map(evaluate)
ok(all.every(x => x.checks.every(c => !/—|–/.test(c.line)) && !/—|–/.test(x.heading)), 'no dashes')
// domains
ok(normDomain('https://www.Acme.ae/about?x=1') === 'acme.ae', 'url to domain')
ok(normDomain('sam@acme.co.uk') === 'acme.co.uk', 'email to domain')
ok(normDomain('acme') === '' && normDomain('a..b.com') === '' && normDomain('<script>.com') === '' && normDomain('') === '', 'bad domains refused')
ok(normDomain('acme.ae:8080') === 'acme.ae' && normDomain('xn--mgbh0fb.ae') === 'xn--mgbh0fb.ae', 'port stripped, punycode kept')
console.log(`email-check: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
