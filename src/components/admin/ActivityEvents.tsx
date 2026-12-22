'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useStudentActivityEvents } from '@/hooks/useAdminActivity'
import { cn } from '@/lib/cn'
import { clock, eventLabel, groupVisits, isMissingRoute, kindPill, tunisTime, type KindPill } from './activity'

export const EVENTS_LIMIT = 500

const PILL: Record<KindPill, string> = {
    page: 'bg-[#EEF4FF] text-[#3538CD]',
    click: 'bg-[#ECFDF3] text-[#067647]',
    link: 'bg-[#FFF6ED] text-[#B54708]',
}

// ActivityEvents is the trail of one day of a student (Tunis time): the pages visited, in order, with what was
// clicked on each (a fixed interface label, never what was typed), and the time spent between the first and the last
// event of a visit.
export default function ActivityEvents({ id, day }: { id: string; day: string }) {
    const t = useTranslations('admin')
    const format = useFormatter()
    const { data, isLoading, isError, error } = useStudentActivityEvents(id, day, EVENTS_LIMIT)
    const title = t('actEventsTitle', { day: format.dateTime(new Date(`${day}T12:00:00Z`), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) })
    const known = (label: string) => (t.has(`actLabel_${label}`) ? t(`actLabel_${label}`) : undefined)
    const visits = groupVisits(data?.items ?? [])
    return (
        <div aria-labelledby="activity-events-h" aria-live="polite" role="region" className="flex flex-col gap-3 rounded-[14px] bg-fill-3 p-3 sm:p-4">
            <div className="flex flex-col gap-1">
                <h3 id="activity-events-h" className="m-0 text-[16px] font-extrabold">
                    {title}
                </h3>
                <p className="m-0 text-[13px] leading-[1.55] text-ink-3">{t('actEventsHint')}</p>
            </div>
            {isLoading ? <div className="sk h-24 rounded-lg" /> : null}
            {isError ? (
                <p role={isMissingRoute(error) ? undefined : 'alert'} className={cn('m-0 text-sm', isMissingRoute(error) ? 'text-ink-3' : 'text-[#B42318]')}>
                    {isMissingRoute(error) ? t('actEventsUnavailable') : t('actEventsError')}
                </p>
            ) : null}
            {data && !data.items.length ? <p className="m-0 text-sm text-ink-3">{t('actEventsNone')}</p> : null}
            {visits.length ? (
                <ol className="m-0 flex list-none flex-col gap-3 p-0">
                    {visits.map((v, i) => (
                        <li key={`${v.items[0].at}-${i}`} className="flex flex-col gap-1.5 rounded-[12px] border border-line bg-white p-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                <code dir="ltr" className="min-w-0 break-all text-[13.5px] font-semibold">
                                    {v.page}
                                </code>
                                <span className="text-[12.5px] tabular-nums text-ink-3">
                                    {v.items.length > 1 ? t('actVisitDuration', { duration: clock(v.seconds) }) : t('actVisitInstant')}
                                </span>
                            </div>
                            <ul className="m-0 flex list-none flex-col gap-1 p-0">
                                {v.items.map((e, k) => {
                                    const pill = kindPill(e.kind)
                                    const label = eventLabel(e.kind, e.label, known, t('actUnlabelled'))
                                    return (
                                        <li key={`${e.at}-${k}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
                                            <time dateTime={e.at} dir="ltr" className="tabular-nums text-ink-3">
                                                {tunisTime(e.at)}
                                            </time>
                                            <span className={cn('rounded-full px-2 py-[2px] text-[12px] font-semibold', PILL[pill])}>{t(`actKind_${pill}`)}</span>
                                            {label ? (
                                                <span dir={pill === 'link' ? 'ltr' : undefined} className="min-w-0 break-words">
                                                    {label}
                                                </span>
                                            ) : null}
                                        </li>
                                    )
                                })}
                            </ul>
                        </li>
                    ))}
                </ol>
            ) : null}
            {data && data.total > data.items.length ? <p className="m-0 text-[13px] text-ink-3">{t('actEventsMore', { shown: data.items.length, total: data.total })}</p> : null}
        </div>
    )
}
