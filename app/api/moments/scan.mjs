// Buying Moments scan, part 4 (Phase 1): new UK companies in the visitor's buyer industries, last 30 days, from the
// Companies House Advanced Search API (key COMPANIES_HOUSE_KEY). Every company shown comes from the register, with
// its own link. Areas are matched by postcode area to UK regions here, because the API's location filter is a loose
// text match on the address (tested 14 Dec: "Greater Manchester" 4 restaurants, "Manchester" 20).
import { SIC } from './sic.mjs'

export const REGIONS = {
  'London': ['E', 'EC', 'N', 'NW', 'SE', 'SW', 'W', 'WC', 'BR', 'CR', 'DA', 'EN', 'HA', 'IG', 'KT', 'RM', 'SM', 'TW', 'UB'],
  'South East': ['BN', 'CT', 'GU', 'HP', 'ME', 'MK', 'OX', 'PO', 'RG', 'RH', 'SL', 'SO', 'TN', 'DA', 'KT'],
  'East of England': ['AL', 'CB', 'CM', 'CO', 'IP', 'LU', 'NR', 'PE', 'SG', 'SS', 'WD'],
  'South West': ['BA', 'BH', 'BS', 'DT', 'EX', 'GL', 'PL', 'SN', 'SP', 'TA', 'TQ', 'TR'],
  'West Midlands': ['B', 'CV', 'DY', 'HR', 'ST', 'TF', 'WR', 'WS', 'WV', 'SY'],
  'East Midlands': ['DE', 'DN', 'LE', 'LN', 'NG', 'NN', 'PE'],
  'North West': ['BB', 'BL', 'CA', 'CH', 'CW', 'FY', 'L', 'LA', 'M', 'OL', 'PR', 'SK', 'WA', 'WN'],
  'Yorkshire and the Humber': ['BD', 'DN', 'HD', 'HG', 'HU', 'HX', 'LS', 'S', 'WF', 'YO'],
  'North East': ['DH', 'DL', 'NE', 'SR', 'TS', 'TD'],
  'Scotland': ['AB', 'DD', 'DG', 'EH', 'FK', 'G', 'HS', 'IV', 'KA', 'KW', 'KY', 'ML', 'PA', 'PH', 'TD', 'ZE'],
  'Wales': ['CF', 'LD', 'LL', 'NP', 'SA', 'SY', 'CH'],
  'Northern Ireland': ['BT'],
}
export const pcArea = pc => (String(pc || '').toUpperCase().match(/^([A-Z]{1,2})[0-9]/) || [])[1] || ''
export function inRegions(pc, regions) {
  if (!regions || !regions.length) return true
  const a = pcArea(pc)
  return !!a && regions.some(r => (REGIONS[r] || []).includes(a))
}

const API = 'https://api.company-information.service.gov.uk/advanced-search/companies'
const day = d => d.toISOString().slice(0, 10)

// One search per industry group (its codes in one call), up to 2 pages of 5,000. Returns every match, newest first.
/**
 * @param {{ name: string, codes: string[] }[]} industries
 * @param {string[]} regions
 * @param {{ key: string, now?: Date, fetchImpl?: (url: string, init?: object) => Promise<any> }} opts
 */
export async function scan(industries, regions, { key, now = new Date(), fetchImpl = fetch }) {
  const to = new Date(now.getTime() - 86400000), from = new Date(now.getTime() - 30 * 86400000)
  const auth = 'Basic ' + Buffer.from(key + ':').toString('base64')
  const byNumber = new Map(), counts = []
  for (const ind of industries) {
    let n = 0
    for (let page = 0; page < 2; page++) {
      const q = new URLSearchParams({ incorporated_from: day(from), incorporated_to: day(to), size: '5000', start_index: String(page * 5000), company_status: 'active' })
      ind.codes.forEach(c => q.append('sic_codes', c))
      const r = await fetchImpl(API + '?' + q, { headers: { Authorization: auth }, signal: AbortSignal.timeout(15000) })
      if (r.status === 404) break   // the API answers 404 when nothing matches
      if (!r.ok) throw new Error('companies house ' + r.status)
      const j = await r.json()
      const items = Array.isArray(j.items) ? j.items : []
      for (const c of items) {
        const pc = c.registered_office_address && c.registered_office_address.postal_code
        if (!c.company_number || !inRegions(pc, regions)) continue
        if (!byNumber.has(c.company_number)) {
          n++   // counted once, under the first industry it matched
          const code = (c.sic_codes || []).find(s => ind.codes.includes(s)) || (c.sic_codes || [])[0] || ''
          byNumber.set(c.company_number, {
            name: String(c.company_name || '').slice(0, 160), number: c.company_number, created: c.date_of_creation || '',
            industry: ind.name, sic: code, sic_name: SIC.get(code) || '',
            town: String((c.registered_office_address || {}).locality || '').slice(0, 60), area: pcArea(pc),
            link: 'https://find-and-update.company-information.service.gov.uk/company/' + encodeURIComponent(c.company_number),
          })
        }
      }
      if (items.length < 5000) break
    }
    counts.push({ industry: ind.name, count: n })
  }
  const all = [...byNumber.values()].sort((a, b) => (b.created || '').localeCompare(a.created || ''))
  return { from: day(from), to: day(to), total: all.length, counts, all }
}

// Formation-agent style names (e.g. "ABC 123 LTD") and holding shells say little: show real-sounding companies first.
const shell = n => /\b(holdings?|nominees?|ventures)\b|\b[0-9]{3,}\b/i.test(n)
export function pick(all, n = 3) {
  return [...all.filter(c => !shell(c.name)), ...all.filter(c => shell(c.name))].slice(0, n)
}

// The visitor named a town or city: keep the companies registered there, and count again.
export function near(res, city) {
  const w = String(city || '').toLowerCase().split(',')[0].trim()
  if (!w) return res
  const all = res.all.filter(c => String(c.town || '').toLowerCase().includes(w))
  return { ...res, all, total: all.length, counts: res.counts.map(c => ({ ...c, count: all.filter(x => x.industry === c.industry).length })) }
}
