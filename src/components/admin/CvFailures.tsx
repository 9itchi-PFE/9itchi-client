'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useFormatter, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { useAdminUserMap } from '@/hooks/useAdminUsers'
import { useCvFailures } from '@/hooks/useAdminStats'
import { cn } from '@/lib/cn'
import { CV_REASONS, reasonCodes } from './cvReasons'
import { shortId } from './payFailures'

const PAGE = 20
const th = 'whitespace-nowrap px-3 py-2 text-start font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-ink-3'
const td = 'px-3 py-2.5 align-top text-[14px]'

// CvFailures is the table of the CV imports whose reading failed over the period: who (name and email read from
// account-api, the short id when it cannot be read), the file, and why. Each row opens the student's page, where the
// original file can be downloaded.
export default function CvFailures({ range }: { range: { from: string; to: string } }) {
    const t = useTranslations('admin')
    const format = useFormatter()
    const [limit, setLimit] = useState(PAGE)
    const { data, isError, isPlaceholderData } = useCvFailures(range, limit)
    const items = data?.items ?? []
    const total = data?.total ?? items.length
    // Only the students of the rows shown are read (and kept): 20 more at each « voir plus ».
    const users = useAdminUserMap([...new Set(items.map((f) => f.user_id))])
    const why = (code: string) => (code === '' ? t('cvReason_none') : CV_REASONS.includes(code) ? t(`cvReason_${code}`) : code)
    return (
        <section
            aria-labelledby="cv-fail-h"
            className={cn('flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5', isPlaceholderData && 'opacity-60')}
        >
            <div className="flex flex-col gap-1">
                <h3 id="cv-fail-h" className="m-0 text-lg font-extrabold">
                    {t('cvFailTitle')}
                </h3>
                <p className="m-0 text-[13.5px] text-ink-3">{t('cvFailSub')}</p>
            </div>
            {isError ? (
                <p role="alert" className="m-0 text-sm text-[#B42318]">
                    {t('cvFailError')}
                </p>
            ) : null}
            {data && items.length === 0 ? <p className="m-0 text-sm text-ink-3">{t('cvFailNone')}</p> : null}
            {items.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b border-line">
                                <th className={th}>{t('payColDate')}</th>
                                <th className={th}>{t('payColStudent')}</th>
                                <th className={th}>{t('cvColFile')}</th>
                                <th className={th}>{t('payColCause')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((f) => {
                                const user = users.get(f.user_id)
                                const when = new Date(f.created_at)
                                const valid = !Number.isNaN(when.getTime())
                                return (
                                    <tr key={f.id} className="border-b border-line-soft last:border-b-0">
                                        <td className={cn(td, 'whitespace-nowrap tabular-nums')} dir="ltr">
                                            {valid ? format.dateTime(when, { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Tunis' }) : '–'}
                                        </td>
                                        <td className={td}>
                                            <Link href={`/admin/users/${f.user_id}`} className="flex flex-col text-ink no-underline hover:text-violet">
                                                <strong className="font-semibold">{user?.name || shortId(f.user_id)}</strong>
                                                {user?.email ? <span className="text-[13px] text-ink-3">{user.email}</span> : null}
                                            </Link>
                                        </td>
                                        <td className={td}>
                                            <span className="block max-w-[260px] truncate" dir="auto" title={f.filename || undefined}>
                                                {f.filename || '–'}
                                            </span>
                                        </td>
                                        <td className={td} title={f.reason || undefined}>
                                            {reasonCodes(f.reason).map(why).join(' → ')}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            ) : null}
            {items.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-ink-3">
                    <span>{t('payFailCount', { shown: items.length, total })}</span>
                    {total > items.length ? (
                        <Button variant="secondary" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
                            {t('payFailMore')}
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </section>
    )
}
