import type { MetadataRoute } from 'next'

const BASE = 'https://rheoai.co.in'

/* The live routes only. Redirected and dark routes (/kai, /nami, /pilot,
 * /managed-outbound and the rest in next.config.ts) stay out. */
const ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/outbound', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/agents', priority: 0.8, changeFrequency: 'monthly' },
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
  { path: '/tools/fit-check', priority: 0.7, changeFrequency: 'monthly' }, // funnel, 2026-12-08
  { path: '/tools/2027-buying-dates', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 2, 2026-12-08
  { path: '/tools/email-safety-check', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 3, 2026-12-10
  { path: '/tools/outbound-plan', priority: 0.7, changeFrequency: 'monthly' }, // funnel magnet 5, 2026-12-11
]

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  return ROUTES.map(r => ({
    url: `${BASE}${r.path === '/' ? '' : r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }))
}
