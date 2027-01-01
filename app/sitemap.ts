import type { MetadataRoute } from 'next'

const BASE = 'https://rheoai.co.in'

/* Real last-change dates per page, kept by deep/build.py --prod (site-lastmod.json: a fingerprint of each built
 * page and the day it last changed). A page with no entry gets no lastmod rather than the build time. */
import LASTMOD from '../site-lastmod.json'
const LM: Record<string, { date: string | null }> = LASTMOD

/* The live routes only. Redirected and dark routes (/kai, /nami, /pilot,
 * /managed-outbound and the rest in next.config.ts) stay out. */
const ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/process', priority: 0.9, changeFrequency: 'weekly' }, // paper and ink, 2026-12-15: replaces /outbound
  { path: '/case-studies', priority: 0.8, changeFrequency: 'monthly' }, // 2026-12-15
  { path: '/free-list', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/call', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/guarantee', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/guarantee-terms', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/guides', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/compare/outsourced-sdr-vs-in-house', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/guides/choosing-a-cold-email-agency', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/compare/ai-sdr-vs-managed-outbound', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/guides/cold-email-rules-by-country', priority: 0.7, changeFrequency: 'monthly' }, // SEO answer page, 2026-12-20
  { path: '/guides/b2b-appointment-setting', priority: 0.7, changeFrequency: 'monthly' }, // SEO answer page, 2026-12-20
  { path: '/guides/meeting-guarantees', priority: 0.7, changeFrequency: 'monthly' }, // SEO answer page, 2026-12-23
  { path: '/guides/cold-emails-per-meeting', priority: 0.7, changeFrequency: 'monthly' }, // SEO answer page, 2026-12-23
  { path: '/tools/fit-check', priority: 0.7, changeFrequency: 'monthly' }, // funnel, 2026-12-08
  { path: '/tools/2027-buying-dates', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 2, 2026-12-08
  { path: '/tools/email-safety-check', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 3, 2026-12-10
  { path: '/tools/outbound-plan', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 5, 2026-12-11
  { path: '/tools/buying-moments', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 6, 2026-12-14
  { path: '/calendar-check', priority: 0.9, changeFrequency: 'monthly' }, // one front door for the free tools, 2027-01-01
  { path: '/teardown', priority: 0.9, changeFrequency: 'monthly' }, // the 10-Meeting Teardown, 2026-12-23
]

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map(r => ({
    url: `${BASE}${r.path === '/' ? '' : r.path}`,
    ...(LM[r.path]?.date ? { lastModified: LM[r.path].date as string } : {}),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }))
}
