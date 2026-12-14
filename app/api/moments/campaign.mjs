// Buying Moments scan, part 3 (after the gate): Claude call 2 writes the campaign: one angle, a three-touch outline and
// one first email to one real company from the scan (or, with none, to the kind of company in their profile).
// The model gets only register facts for that company (name, industry, town, date registered) and may not add others.
export const GUARANTEE = "From your second month, for firms that pass our fit check: 10 qualified meetings a month, or a tenth of that month's fee back for each one we miss."   // as on /tools/outbound-plan and /guarantee

const str = (d, n) => ({ type: 'string', description: d + ' (at most ' + n + ' characters)' })
// Structured outputs reject length, count and pattern keywords: they are dropped here and enforced in shape().
const DROP = ['maxLength', 'minLength', 'maxItems', 'minItems', 'pattern']
export function apiSafe(x) { if (Array.isArray(x)) return x.map(apiSafe); if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([k]) => !DROP.includes(k)).map(([k, v]) => [k, apiSafe(v)])); return x }
export function schema() {
  return apiSafe({
    type: 'object', additionalProperties: false, required: ['angle', 'touches', 'email'],
    properties: {
      angle: str('The one reason this buyer should talk now, one or two plain sentences', 300),
      touches: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object', additionalProperties: false, required: ['when', 'point'], properties: {
        when: str('When it goes, e.g. Day 1, Day 4, Day 9', 20), point: str('What this email says, one sentence', 200) } } },
      email: { type: 'object', additionalProperties: false, required: ['subject', 'body'], properties: {
        subject: str('Subject line, under 8 words, lower case is fine', 80),
        body: str('The first email, under 110 words, plain text, no links, signed "Best," with no name', 900) } },
    },
  })
}

export function prompt(brief, target) {
  const system = 'You write a short cold email campaign for a business, shown in a free tool on rheoai.co.in. '
    + 'Plain British English, no dashes, no marketing words, no exclamation marks, no links, no prices, no claims of results, no invented facts. '
    + 'About the recipient company, use only the facts given. Do not say how you found them beyond "we saw you registered recently" when a date is given. '
    + 'Three touches at most. The first email opens with the reason to talk, makes one offer, and ends with one simple question.'
  const who = target
    ? 'Write the first email to this company (facts from Companies House): ' + target.name + ', ' + (target.sic_name || target.industry) + (target.town ? ', ' + target.town : '') + ', registered on ' + target.created + '.'
    : 'Write the first email to a typical company in their first target industry; use [Company] for its name.'
  const user = 'The sender sells: ' + brief.sells + '\nTo: ' + brief.buyers
    + '\nTheir buyers: ' + brief.industries.map(i => i.name + ' (' + i.why + ')').join('; ')
    + '\nWho signs: ' + brief.titles.map(t => t.title).join(', ') + '\n\n' + who
  return { system, user }
}

import { guard, suspicious } from './guard.mjs'
const clean = (s, n) => guard(s, n)
export function shape(out) {
  const o = out && typeof out === 'object' ? out : {}
  const touches = (Array.isArray(o.touches) ? o.touches : []).slice(0, 3).map(t => ({ when: clean(t && t.when, 20), point: clean(t && t.point, 200) })).filter(t => t.point)
  const e = o.email && typeof o.email === 'object' ? o.email : {}
  // An email body that echoes instructions is not shown or sent at all.
  if (suspicious(o.angle) || suspicious(e.subject) || suspicious(e.body)) return null
  return { angle: clean(o.angle, 300), touches, email: { subject: clean(e.subject, 80), body: clean(e.body, 900) } }
}
