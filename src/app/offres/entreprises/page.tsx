import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { auth } from '@/auth'
import CompaniesPage from '@/components/public/CompaniesPage'
import { getPublicOffers } from '@/lib/publicJob'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('public.companies')
    const title = t('metaTitle')
    const description = t('metaDescription')
    return {
        title,
        description,
        alternates: { canonical: '/offres/entreprises' },
        openGraph: { type: 'website', title, description, url: '/offres/entreprises' },
        twitter: { card: 'summary', title, description },
    }
}

// /offres/entreprises: every company with open PFE offers, those with a PFE book first.
export default async function Page() {
    const session = await auth()
    if (session && !session.error && session.user?.role !== 'admin') redirect('/jobs')
    const data = await getPublicOffers({})
    return <CompaniesPage data={data === 'missing' ? null : data} />
}
