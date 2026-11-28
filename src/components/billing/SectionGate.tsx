'use client'

import { useEffect, type PropsWithChildren } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import Paywall from '@/components/outreach/Paywall'
import { PageSpinner } from '@/components/ui/Spinner'
import { useSections } from '@/hooks/useSections'
import { onboardingNext, sectionsOf } from '@/lib/sections'

// SectionGate shows a page only when the student's plan (or a grant) opens its section; otherwise the
// subscription call to action. A closed sign-up step is skipped (the CV import, then the preferences).
export default function SectionGate({ children }: PropsWithChildren) {
    const t = useTranslations('common')
    const path = usePathname()
    const router = useRouter()
    const { loading, quotas, canOpen } = useSections()
    const next = loading ? null : onboardingNext(path, quotas)
    useEffect(() => {
        if (next) router.replace(next)
    }, [next, router])
    if (sectionsOf(path).length === 0) return children
    if (loading || next) return <PageSpinner label={t('loading')} />
    if (canOpen(path)) return children
    return (
        <div className="mx-auto w-full max-w-[720px] px-4 py-16 sm:px-8">
            <Paywall reason="plan" what="section" />
        </div>
    )
}
