import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import HowItWorks from '@/components/public/HowItWorks'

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
export default function Page() {
    return <HowItWorks />
}
