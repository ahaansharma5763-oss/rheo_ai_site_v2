// The details step (15 Dec 2026, Ahaan: "we would require their business mail. We won't accept private mails"): name, work
// email, phone and company, asked once everything else is in and before the report is built. Same rules on the page.
export const FREE = 'gmail googlemail yahoo ymail rocketmail outlook hotmail live msn passport icloud me mac aol aim proton protonmail pm gmx mail email inbox zohomail yandex ya rediffmail rediff tutanota tuta tutamail fastmail hey hushmail mailinator guerrillamail 10minutemail tempmail temp-mail yopmail trashmail sharklasers getnada dispostable maildrop moakt throwawaymail btinternet btopenworld talktalk virginmedia ntlworld blueyonder comcast verizon att sbcglobal bellsouth cox charter earthlink optonline web t-online freenet orange wanadoo laposte sfr free libero virgilio tiscali alice qq 163 126 sina sohu foxmail naver daum hanmail bigpond optusnet rogers shaw sympatico telus emirates eim indiatimes sify bol uol terra seznam wp o2 onet interia abv mailru bk list rambler'.split(' ')
// Short or ambiguous words are free mail only at these exact addresses (a company may own me.example or free.example).
const EXACT = { me: ['me.com'], mac: ['mac.com'], mail: ['mail.com', 'mail.ru'], email: ['email.com'], inbox: ['inbox.com', 'inbox.lv', 'inbox.ru'], live: null, web: ['web.de'], free: ['free.fr'], orange: ['orange.fr'], alice: ['alice.it'],
  att: ['att.net'], cox: ['cox.net'], charter: ['charter.net'], verizon: ['verizon.net'], comcast: ['comcast.net'], rogers: ['rogers.com'], shaw: ['shaw.ca'], telus: ['telus.net'], emirates: ['emirates.net.ae'], eim: ['eim.ae'], list: ['list.ru'], bk: ['bk.ru'], ya: ['ya.ru'],
  hey: ['hey.com'], pm: ['pm.me'], proton: ['proton.me'], passport: ['passport.com'], wp: ['wp.pl'], o2: ['o2.pl', 'o2.co.uk'], terra: ['terra.com.br'], bol: ['bol.com.br'], uol: ['uol.com.br'], sina: ['sina.com', 'sina.cn'], aim: ['aim.com'], msn: ['msn.com'], virgilio: ['virgilio.it'], libero: ['libero.it'], sfr: ['sfr.fr'], onet: ['onet.pl'], interia: ['interia.pl'], daum: ['daum.net'], tuta: ['tuta.com', 'tuta.io'], rediff: ['rediff.com'], sify: ['sify.com'], indiatimes: ['indiatimes.com'], mailru: ['mail.ru'], freenet: ['freenet.de'], tiscali: ['tiscali.it', 'tiscali.co.uk'], earthlink: ['earthlink.net'], talktalk: ['talktalk.net'], fastmail: ['fastmail.com', 'fastmail.fm'], yandex: null, qq: ['qq.com'], 163: ['163.com'], 126: ['126.com'] }
export function freeMail(email) {
  const d = String(email || '').toLowerCase().split('@')[1] || ''
  const w = d.split('.')[0]
  if (!FREE.includes(w)) return false
  const ex = EXACT[w]
  return ex ? ex.includes(d) : d.split('.').length <= 3
}
// Digits only, 7 to 15 of them (the most an international number has), with the plus kept.
export function phone(v) {
  const s = String(v == null ? '' : v).trim()
  if (!s || /[^\d\s().+/-]/.test(s)) return ''
  const d = s.replace(/\D/g, '')
  if (d.length < 7 || d.length > 15 || /^(\d)\1+$/.test(d)) return ''
  return (/^\s*(\+|00)/.test(s) ? '+' + d.replace(/^00/, '') : d)
}
