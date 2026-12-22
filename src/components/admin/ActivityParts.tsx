'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'
import { loginWithoutActivity } from './activity'

// useWhen formats an instant as day, month, year and hour (Tunis time comes from the provider's time zone); '–' when there is none.
export function useWhen() {
    const format = useFormatter()
    return (iso?: string | null) =>
        iso ? format.dateTime(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–'
}

// PlanPill says Free or Paid (with the plan name when it is known) for a student.
export function PlanPill({ paid, name, className }: { paid: boolean; name?: string; className?: string }) {
    const t = useTranslations('admin')
    return (
        <span
            data-plan={paid ? 'paid' : 'free'}
            title={paid && name ? name : undefined}
            className={cn('inline-block rounded-full px-2.5 py-[3px] text-[12.5px] font-semibold', paid ? 'bg-ok-bg text-ok-fg' : 'bg-fill-3 text-ink-2', className)}
        >
            {paid ? (name ? t('planPaidNamed', { name }) : t('planPaid')) : t('planFree')}
        </span>
    )
}

// ActivityBadge says « connecté sans activité »: signed in (or silently renewed) but no real interaction for over a day.
export function ActivityBadge({ lastLogin, lastActive, className }: { lastLogin?: string | null; lastActive?: string | null; className?: string }) {
    const t = useTranslations('admin')
    if (!loginWithoutActivity(lastLogin, lastActive)) return null
    return (
        <span title={t('actLoginOnlyTip')} className={cn('inline-block rounded-full bg-[#FFF6ED] px-2.5 py-[3px] text-[12.5px] font-semibold text-[#B54708]', className)}>
            {t('actLoginOnly')}
        </span>
    )
}
