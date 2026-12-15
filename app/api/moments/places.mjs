// Where the visitor's buyers are (15 Dec 2026, Ahaan: "We don't want to direct it only to the UK. I wanted to cover the
// entire globe"). The page sends ISO country codes, never names: names come from here. WW = anywhere.
// The same list is in moments.html (const CC); moments.test.mjs checks that the two match.
export const CC = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BZ CA CD CF CG CH CI CL CM CN CO CR CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PY QA RO RS RW SA SB SC SE SG SI SK SL SM SN SO SR SS SV SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VC VE VN VU WS XK YE ZA ZM ZW'.split(' ')
const names = new Intl.DisplayNames(['en'], { type: 'region' })
// Names that take "the" in a sentence ("in the United States"); the same list is in moments.html.
export const THE = 'AE BS CF DO GB GM KM MV NL PH SB US'.split(' ')
export const placeName = c => c === 'WW' ? 'anywhere in the world' : CC.includes(c) ? (THE.includes(c) ? 'the ' : '') + names.of(c) : ''
// Up to three countries, or anywhere.
export function places(v) {
  const l = Array.isArray(v) ? [...new Set(v.map(String))].filter(c => c === 'WW' || CC.includes(c)) : []
  return l.includes('WW') ? ['WW'] : l.slice(0, 3)
}
