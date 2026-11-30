import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { auth } from '@/auth'
import CitiesPage from '@/components/public/CitiesPage'
import { getPublicOffers } from '@/lib/publicJob'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('public.cities')
    const title = t('metaTitle')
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
    return <CitiesPage data={data === 'missing' ? null : data} />
}
