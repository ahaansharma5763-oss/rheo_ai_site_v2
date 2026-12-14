// Guard rails for AI text that started from a third party's homepage (funnel session, 2026-12-14; Ahaan: "keep checks
// and measures in case of prompt injections"). Every model-written field passes through here before it reaches the
// page or the email: contact details are removed, and a field that echoes instructions or role-play is dropped whole.
const INJECT = /\b(ignore|disregard|forget)\b[^.]{0,40}\b(previous|prior|above|earlier|all)\b|\bsystem prompt\b|\b(you are now|act as|pretend to be)\b|\binstructions?\b[^.]{0,30}\b(follow|override|new)\b|<\/?[a-z]|\{\{|\]\]|\bjailbreak\b/i
const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/g
const URL = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|ai|co|uk|in|ae|biz|info|xyz|ru|cn|top)(?:\/\S*)?\b/gi

export function suspicious(s) { return INJECT.test(String(s || '')) }
// Clean one model-written field: drop it if it looks like an injection; remove links, emails and phone numbers.
export function guard(s, n) {
  const t = String(s || '')
  if (suspicious(t)) return ''
  return t.replace(/[–—]/g, ',').replace(EMAIL, '').replace(URL, '').replace(PHONE, m => /^\d{4}-\d\d-\d\d$/.test(m.trim()) || (m.match(/\d/g) || []).length < 9 ? m : '').replace(/[<>]/g, '')
    .replace(/[ \t]+/g, ' ').replace(/ +([,.])/g, '$1').trim().slice(0, n)
}
