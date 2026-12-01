import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { auth } from '@/auth'
import CitiesPage from '@/components/public/CitiesPage'
import { seasonYear } from '@/components/public/listSeo'
import { breadcrumbs, getPublicOffers, ldJson } from '@/lib/publicJob'
import { siteUrl } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('public.cities')
    const title = t('metaTitle', { year: seasonYear() })
    const description = t('metaDescription')
    return {
        title,
        description,
        alternates: { canonical: '/offres/villes' },
        openGraph: { type: 'website', title, description, url: '/offres/villes' },
        twitter: { card: 'summary', title, description },
    }
}

// /offres/villes: where the open PFE offers are, by governorate and by country.
export default async function Page() {
    const session = await auth()
    if (session && !session.error && session.user?.role !== 'admin') redirect('/jobs')
    const data = await getPublicOffers({})
    const t = await getTranslations('public.list')
    const tp = await getTranslations('public.nav')
    const base = siteUrl()
    const crumbs = breadcrumbs([
        { name: t('home'), url: `${base}/` },
        { name: t('offers'), url: `${base}/offres` },
        { name: tp('citiesTitle'), url: `${base}/offres/villes` },
    ])
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbs) }} />
            <CitiesPage data={data === 'missing' ? null : data} />
        </>
    )
}
