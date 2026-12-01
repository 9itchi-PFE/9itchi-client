import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import HowItWorks from '@/components/public/HowItWorks'
import { breadcrumbs, ldJson } from '@/lib/publicJob'
import { siteUrl } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('public.how')
    const title = t('metaTitle')
    const description = t('metaDescription')
    return {
        title,
        description,
        alternates: { canonical: '/comment-ca-marche' },
        openGraph: { type: 'website', title, description, url: '/comment-ca-marche' },
        twitter: { card: 'summary', title, description },
    }
}

// /comment-ca-marche: how 9itchi works, open to everyone (signed in or not).
export default async function Page() {
    const t = await getTranslations('public')
    const base = siteUrl()
    const crumbs = breadcrumbs([
        { name: t('list.home'), url: `${base}/` },
        { name: t('how.metaTitle'), url: `${base}/comment-ca-marche` },
    ])
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbs) }} />
            <HowItWorks />
        </>
    )
}
