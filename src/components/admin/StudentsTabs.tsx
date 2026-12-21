'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'

// StudentsTabs switches between the two views of the students: the list and the activity overview.
export default function StudentsTabs({ current }: { current: 'list' | 'activity' }) {
    const t = useTranslations('admin')
    const tab = (on: boolean) =>
        cn(
            'hit inline-flex h-10 items-center rounded-[9px] px-4 text-[15px] font-semibold no-underline',
            on ? 'bg-white text-ink shadow-[0_1px_2px_rgba(16,24,40,.1)]' : 'text-ink-3 hover:text-ink',
        )
    return (
        <nav aria-label={t('actTabs')} className="flex gap-0.5 self-start rounded-xl bg-[#EFF0F2] p-[3px]">
            <Link href="/admin/users" aria-current={current === 'list' ? 'page' : undefined} className={tab(current === 'list')}>
                {t('actTabList')}
            </Link>
            <Link href="/admin/users/activity" aria-current={current === 'activity' ? 'page' : undefined} className={tab(current === 'activity')}>
                {t('actTabActivity')}
            </Link>
        </nav>
    )
}
