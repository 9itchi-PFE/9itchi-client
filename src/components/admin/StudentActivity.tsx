'use client'

import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { useStudentActivity } from '@/hooks/useAdminActivity'
import { useStudentSubscription } from '@/hooks/useAdminUsers'
import { cn } from '@/lib/cn'
import { timeline, tunisDay } from './activity'
import ActivityEvents from './ActivityEvents'
import { PlanPill } from './ActivityParts'

export const ACTIVITY_DAYS = 30

// CopyValue is a value with a small button that copies it.
function CopyValue({ value, label, done }: { value: string; label: string; done: string }) {
    const [copied, setCopied] = useState(false)
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
        } catch {
            // No clipboard (insecure page): the id stays selectable.
        }
    }
    return (
        <span className="flex items-center gap-2" dir="ltr">
            <code className="select-all rounded-md bg-fill-3 px-2 py-1 text-[13.5px]">{value}</code>
            <button
                type="button"
                onClick={copy}
                aria-label={label}
                className="hit cursor-pointer rounded-md border border-line bg-white px-2 text-[12.5px] font-semibold text-ink-2"
            >
                {copied ? done : '⧉'}
            </button>
        </span>
    )
}

// TrackingId is the pseudonymous id of the student in Umami, with the steps to find them there.
export function TrackingId({ value }: { value?: string }) {
    const t = useTranslations('admin')
    if (!value) return null
    return (
        <div className="flex flex-col gap-2 rounded-[14px] bg-fill-3 p-4">
            <span className="text-[13.5px] font-semibold text-ink-2">{t('actTrackingId')}</span>
            <CopyValue value={value} label={t('actCopy')} done={t('actCopied')} />
            <p className="m-0 text-[13px] leading-[1.55] text-ink-3">{t('actUmamiHint')}</p>
        </div>
    )
}

// StudentActivity is the first-party timeline of a student: one bar per Tunis day over the last 30 days (the clicks of
// the day; hover for the pages and the last page), the days listed under it (each bar and row opens that day's trail
// of pages and clicks, the latest active day by default), and the id to find them in Umami.
export default function StudentActivity({ id, trackingId }: { id: string; trackingId?: string }) {
    const t = useTranslations('admin')
    const format = useFormatter()
    const { data, isLoading, isError } = useStudentActivity(id, ACTIVITY_DAYS)
    // Same query as the student file's plan row, so no extra call; nothing is shown while it is unknown or failed.
    const sub = useStudentSubscription(id).data
    const [picked, setPicked] = useState<string | null>(null)
    const today = tunisDay(new Date())
    const days = timeline(data?.items ?? [], ACTIVITY_DAYS, today)
    const active = days.filter((d) => d.interactions > 0)
    const selected = picked ?? active[active.length - 1]?.day ?? null
    const interactions = active.reduce((n, d) => n + d.interactions, 0)
    const shown = (day: string) => format.dateTime(new Date(`${day}T12:00:00Z`), { day: 'numeric', month: 'short', timeZone: 'UTC' })
    return (
        <section aria-labelledby="activity-h" className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5">
            <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-3">
                    <h2 id="activity-h" className="m-0 text-xl font-extrabold">
                        {t('actDetailTitle', { days: ACTIVITY_DAYS })}
                    </h2>
                    {sub ? <PlanPill paid={!sub.is_free && !!sub.subscription} name={sub.plan?.name} /> : null}
                </div>
                <p className="m-0 text-[13.5px] leading-[1.55] text-ink-3">{t('actDetailHint')}</p>
            </div>
            {isLoading ? <div className="sk h-32 rounded-lg" /> : null}
            {isError ? (
                <p role="alert" className="m-0 text-sm text-[#B42318]">
                    {t('sPartError')}
                </p>
            ) : null}
            {data ? (
                <>
                    <p className="m-0 text-[14.5px] font-semibold tabular-nums">
                        {active.length
                            ? t('actTotals', { days: active.length, interactions: format.number(interactions) })
                            : t('actDetailNone')}
                    </p>
                    <ul aria-label={t('actDetailTitle', { days: ACTIVITY_DAYS })} className="m-0 flex h-28 list-none items-end gap-[3px] p-0">
                        {days.map((d) => {
                            const label = d.interactions
                                ? t('actBar', { day: shown(d.day), interactions: d.interactions, pages: d.pages, page: d.lastPage || '–' })
                                : t('actBarNone', { day: shown(d.day) })
                            return (
                                <li key={d.day} className="h-full min-w-0 flex-1">
                                    <button
                                        type="button"
                                        title={label}
                                        aria-label={label}
                                        aria-pressed={d.day === selected}
                                        onClick={() => setPicked(d.day)}
                                        className={cn(
                                            'flex h-full w-full cursor-pointer items-end rounded-sm border-0 bg-fill-3 p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet',
                                            d.day === selected && 'ring-2 ring-ink',
                                        )}
                                    >
                                        <span
                                            aria-hidden
                                            className={cn('block w-full rounded-sm', d.day === today ? 'bg-ember' : 'bg-violet')}
                                            style={{ height: `${d.height}%` }}
                                        />
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                    <div className="flex justify-between text-[12px] text-ink-3" aria-hidden>
                        <span>{shown(days[0].day)}</span>
                        <span>{shown(today)}</span>
                    </div>
                    {active.length ? (
                        <div className="overflow-x-auto">
                            <div aria-hidden className="grid min-w-[480px] grid-cols-[110px_90px_70px_minmax(0,1fr)] gap-3 rounded-[10px] bg-fill-3 px-3 py-2 text-[13px] font-semibold text-ink-3">
                                <span>{t('actColDay')}</span>
                                <span>{t('colInteractions')}</span>
                                <span>{t('actColPages')}</span>
                                <span>{t('colLastPage')}</span>
                            </div>
                            <ul aria-label={t('actDetailTitle', { days: ACTIVITY_DAYS })} className="m-0 list-none p-0">
                                {[...active].reverse().map((d) => (
                                    <li key={d.day} className="border-b border-line-soft">
                                        <button
                                            type="button"
                                            aria-pressed={d.day === selected}
                                            aria-label={t('actDayOpen', { day: shown(d.day), interactions: d.interactions, pages: d.pages })}
                                            onClick={() => setPicked(d.day)}
                                            className={cn(
                                                'grid w-full min-w-[480px] cursor-pointer grid-cols-[110px_90px_70px_minmax(0,1fr)] gap-3 border-0 bg-transparent px-3 py-2.5 text-start text-[14px] tabular-nums focus-visible:outline-2 focus-visible:outline-violet',
                                                d.day === selected && 'bg-fill-3 font-semibold',
                                            )}
                                        >
                                            <span>{shown(d.day)}</span>
                                            <span>{d.interactions}</span>
                                            <span>{d.pages}</span>
                                            <span dir="ltr" className="truncate text-start" title={d.lastPage}>
                                                {d.lastPage || '–'}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                    {selected ? <ActivityEvents id={id} day={selected} /> : null}
                </>
            ) : null}
            <TrackingId value={trackingId} />
        </section>
    )
}
