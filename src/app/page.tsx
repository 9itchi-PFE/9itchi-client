import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { auth } from '@/auth'
import HomeScreen from '@/components/public/HomeScreen'
import { ABROAD, REMOTE } from '@/components/public/listSeo'
import { seasonYear } from '@/components/public/listSeo'
import { getPublicOffers, ldJson } from '@/lib/publicJob'
import { siteUrl } from '@/lib/site'

// What searchers type (stage PFE, Tunisie, the season's year, PFE book) and how many offers are open today. The
// canonical address is set here and not in the root layout, which every other page would inherit.
export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('public.meta')
    const offers = await getPublicOffers({})
    const title = t('homeTitle', { year: seasonYear() })
    const description = t('homeDescription', { count: offers && offers !== 'missing' ? (offers.all_total ?? offers.total) : 0 })
    return {
        title: { absolute: title },
        description,
        alternates: { canonical: '/' },
        // A page's openGraph replaces the layout's whole: the site name, locale and logo are given again.
        openGraph: {
            type: 'website',
            siteName: '9itchi PFE',
            locale: 'fr_TN',
            title,
            description,
            url: '/',
            images: [{ url: '/img/9itchi-logo.png', alt: '9itchi PFE' }],
        },
        twitter: { card: 'summary', title, description, images: ['/img/9itchi-logo.png'] },
    }
}

// Screen 7.1. A signed-in visitor goes straight to their own home: the offers, or the admin.
export default async function Home() {
    const session = await auth()
    if (session && !session.error) redirect(session.user?.role === 'admin' ? '/admin' : '/jobs')
    const url = siteUrl()
    // Who runs the site and what it is, for search engines (name, logo, address).
    const data = [
        { '@context': 'https://schema.org', '@type': 'Organization', name: '9itchi PFE', url, logo: `${url}/img/9itchi-logo.png` },
        { '@context': 'https://schema.org', '@type': 'WebSite', name: '9itchi PFE', url, inLanguage: 'fr-TN' },
    ]
    // The board in numbers, read on the server (job-api caches it 10 minutes); null when job-api does not answer.
    const offers = await getPublicOffers({})
    const board = offers && offers !== 'missing' ? { offers: offers.all_total ?? offers.total, books: offers.books ?? 0 } : null
    // What the home page links to, so search engines reach the city and company pages from it: the cities with the
    // most offers, remote work and abroad, and the companies with the most PFE book topics.
    const explore =
        offers && offers !== 'missing'
            ? {
                  cities: offers.cities.filter((c) => c.slug !== REMOTE && c.slug !== ABROAD).slice(0, 4),
                  away: offers.cities.filter((c) => c.slug === REMOTE || c.slug === ABROAD),
                  books: offers.companies
                      .filter((c) => (c.books ?? 0) > 0)
                      .sort((a, b) => (b.books ?? 0) - (a.books ?? 0))
                      .slice(0, 4),
              }
            : null
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />
            <HomeScreen board={board} explore={explore} />
        </>
    )
}
