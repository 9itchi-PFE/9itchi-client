import { getServerBaseUrl } from '@/configs/services.config'
import type { PublicFilters, PublicJob, PublicOffers } from '@/types/job'
import type { CompanyLogo } from '@/types/logo'
import { slug } from '@/lib/slug'
import { companyKey } from '@/components/jobs/offer'

// Server side only: what search engines need of a shared offer (title, text, dates), fetched from job-api's public
// route and cached 5 minutes like the route itself. null when it does not exist or job-api does not answer.
export async function getPublicJob(id: string): Promise<PublicJob | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null
    try {
        const res = await fetch(`${getServerBaseUrl('job')}/public/jobs/${id}`, { next: { revalidate: 300 } })
        return res.ok ? ((await res.json()) as PublicJob) : null
    } catch {
        return null
    }
}

// getPublicOffers is a public list page (all offers, one city or one company, with its search and filters):
// 'missing' for an unknown city, company or page (a 404 to search engines), null when job-api does not answer.
export async function getPublicOffers(q: { city?: string; company?: string; page?: number } & PublicFilters): Promise<PublicOffers | 'missing' | null> {
    const params = new URLSearchParams()
    if (q.city) params.set('city', q.city)
    if (q.company) params.set('company', q.company)
    if (q.page && q.page > 1) params.set('page', String(q.page))
    if (q.q) params.set('q', q.q)
    if (q.paid) params.set('paid', 'true')
    if (q.remote) params.set('remote', 'true')
    if (q.book) params.set('book', 'true')
    if (q.months) params.set('months', q.months)
    if (q.sort) params.set('sort', q.sort)
    try {
        const res = await fetch(`${getServerBaseUrl('job')}/public/offers?${params}`, { next: { revalidate: 600 } })
        if (res.status === 404 || res.status === 400) return 'missing'
        return res.ok ? ((await res.json()) as PublicOffers) : null
    } catch {
        return null
    }
}

// The published offers still open, for the sitemap (empty when job-api does not answer).
export async function getPublicJobIndex(): Promise<{ id: string; updated_at: string }[]> {
    try {
        const res = await fetch(`${getServerBaseUrl('job')}/public/jobs`, { next: { revalidate: 3600 } })
        if (!res.ok) return []
        return ((await res.json()) as { items?: { id: string; updated_at: string }[] }).items ?? []
    } catch {
        return []
    }
}

// getPublicLogo is the public address of a company's logo for structured data, or undefined when it has none or job-api
// does not answer. The list is cached 5 minutes, like job-api's.
export async function getPublicLogo(company: string, base: string): Promise<string | undefined> {
    try {
        const res = await fetch(`${getServerBaseUrl('job')}/public/logos`, { next: { revalidate: 300 } })
        if (!res.ok) return undefined
        const key = companyKey(company)
        const logo = ((await res.json()) as { items?: CompanyLogo[] }).items?.find((l) => l.key === key)
        return logo ? `${base}/api/proxy/job/public/logos/${encodeURIComponent(logo.key)}?v=${logo.version}` : undefined
    } catch {
        return undefined
    }
}

// plain turns an offer's text into one line for a description: no markup, no repeated spaces, cut on a word.
export function plain(text: string, max = 155): string {
    const s = text
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    if (s.length <= max) return s
    const cut = s.slice(0, max - 1)
    return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`
}

// jobPosting is the schema.org JobPosting of an open offer: what Google needs to show it in its job results.
export function jobPosting(job: PublicJob, url: string, logo?: string) {
    const data: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: job.title,
        description: job.description || `${job.title} chez ${job.company}`,
        identifier: { '@type': 'PropertyValue', name: '9itchi PFE', value: job.id },
        datePosted: (job.posted_at ?? '').slice(0, 10) || undefined,
        employmentType: 'INTERN',
        hiringOrganization: { '@type': 'Organization', name: job.company, logo },
        url,
        directApply: false,
    }
    if (job.closes_on) data.validThrough = `${job.closes_on}T23:59:59+01:00`
    if (job.work_mode === 'remote') {
        data.jobLocationType = 'TELECOMMUTE'
        data.applicantLocationRequirements = { '@type': 'Country', name: 'Tunisia' }
    }
    if (job.location || job.work_mode !== 'remote') {
        data.jobLocation = {
            '@type': 'Place',
            address: {
                '@type': 'PostalAddress',
                addressLocality: job.location || undefined,
                addressRegion: regionOf(job.city),
                addressCountry: countryOf(job),
            },
        }
    }
    if (job.stipend_tnd) {
        data.baseSalary = { '@type': 'MonetaryAmount', currency: 'TND', value: { '@type': 'QuantitativeValue', value: job.stipend_tnd, unitText: 'MONTH' } }
    }
    if (job.skills?.length) data.skills = job.skills.join(', ')
    return data
}

// regionOf is the governorate job-api lists an offer under, when it is one (not remote work or abroad).
function regionOf(city?: string): string | undefined {
    return city && city !== 'Télétravail' && city !== "À l'étranger" ? city : undefined
}

// countryOf is the country of an offer for search engines: the one job-api read from its location, else Tunisia for
// an offer listed in Tunisia; an offer abroad whose country is not known gets none rather than a wrong one.
function countryOf(job: PublicJob): string | undefined {
    if (job.country_code) return job.country_code
    return job.city === "À l'étranger" ? undefined : 'TN'
}

// breadcrumbs is the schema.org BreadcrumbList of a public page: name and absolute address of each step.
export function breadcrumbs(steps: { name: string; url?: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: s.url })),
    }
}

// offerCrumbs is the way to an offer: home, offers, its city's page when it has one, the offer.
export function offerCrumbs(job: PublicJob, base: string, t: { home: string; offers: string }) {
    const city = job.city ? slug(job.city) : ''
    return breadcrumbs([
        { name: t.home, url: `${base}/` },
        { name: t.offers, url: `${base}/offres` },
        ...(city && job.city ? [{ name: job.city, url: `${base}/offres/ville/${city}` }] : []),
        { name: job.title, url: `${base}/offres/${job.id}` },
    ])
}

// ldJson writes structured data for a <script type="application/ld+json">: a « < » in the text cannot close the tag.
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
