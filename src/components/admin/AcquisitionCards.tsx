'use client'

import { useTranslations } from 'next-intl'
import { useActiveSubscriptions, useFunnelStats, useSourceStats } from '@/hooks/useAdminStats'
import { cn } from '@/lib/cn'
import { FUNNEL_STAGES, SMALL_COHORT, funnelRows, sourceLabel, sourceRows, subscriptionFigures, type FunnelStage, type SourceNames } from './acquisition'
import { Kpi } from './SourcesScreen'
import { share } from './stats'

type Range = { from: string; to: string }

const card = 'flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5'
const th = 'whitespace-nowrap px-3 py-2 text-start font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-ink-3'
const td = 'px-3 py-2.5 align-top text-[14px]'

const COLUMN: Record<FunnelStage, string> = { first_cv: 'funColCv', first_application: 'funColApplication', paid: 'funColPaid' }

function useSourceNames(): SourceNames {
    const t = useTranslations('admin')
    return { all: t('srcAll'), unknown: t('srcUnknown'), direct: t('srcDirect'), other: t('srcOther') }
}

function ErrorLine({ message }: { message: string }) {
    return (
        <p role="alert" className="m-0 text-sm text-[#B42318]">
            {message}
        </p>
    )
}

// SourcesCard is how many students signed up in the period from each source (a referrer or a campaign tag).
function SourcesCard({ range }: { range: Range }) {
    const t = useTranslations('admin')
    const names = useSourceNames()
    const { data, isError, isPlaceholderData } = useSourceStats(range)
    const { rows, total } = sourceRows(data)
    const max = Math.max(1, ...rows.map((r) => r.registrations))
    return (
        <section aria-labelledby="src-h" aria-busy={!data && !isError} className={cn(card, isPlaceholderData && 'opacity-60')}>
            <div className="flex flex-col gap-1">
                <h2 id="src-h" className="m-0 text-lg font-extrabold">
                    {t('srcTitle')}
                </h2>
                <p className="m-0 text-[13.5px] leading-[1.55] text-ink-3">{t('srcNote')}</p>
            </div>
            {isError ? <ErrorLine message={t('srcError')} /> : null}
            {data && rows.length === 0 ? <p className="m-0 text-sm text-ink-3">{t('srcNone')}</p> : null}
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {rows.map((r) => (
                    <li key={r.source} className="grid grid-cols-[minmax(120px,1fr)_2fr_auto] items-center gap-4 text-[14.5px]">
                        <span className="sr-only">{t('srcRow', { source: sourceLabel(r.source, names), count: r.registrations, share: r.share ?? 0 })}</span>
                        <span aria-hidden className="truncate">
                            {sourceLabel(r.source, names)}
                        </span>
                        <span aria-hidden className="h-6 overflow-hidden rounded-lg bg-fill">
                            <span className="block h-full rounded-lg bg-violet" style={{ width: `${share(r.registrations, max)}%` }} />
                        </span>
                        <strong aria-hidden className="min-w-[72px] text-end tabular-nums">
                            {r.registrations} <span className="font-normal text-ink-3">({r.share ?? 0}%)</span>
                        </strong>
                    </li>
                ))}
            </ul>
            {rows.length > 0 ? <p className="m-0 text-[13px] text-ink-3">{t('srcTotal', { count: total })}</p> : null}
        </section>
    )
}

// FunnelCard follows the students registered in the period, per source: first CV, first application, payment, each
// with its share of the step before. A cohort under SMALL_COHORT is flagged: its percentages say nothing yet.
function FunnelCard({ range }: { range: Range }) {
    const t = useTranslations('admin')
    const names = useSourceNames()
    const { data, isError, isPlaceholderData } = useFunnelStats(range)
    const rows = funnelRows(data)
    const empty = !!data && (rows.length === 0 || rows[0].registered === 0)
    const anySmall = rows.some((r) => r.small && r.registered > 0)
    return (
        <section aria-labelledby="fun-h" aria-busy={!data && !isError} className={cn(card, isPlaceholderData && 'opacity-60')}>
            <div className="flex flex-col gap-1">
                <h2 id="fun-h" className="m-0 text-lg font-extrabold">
                    {t('funTitle')}
                </h2>
                <p className="m-0 max-w-[900px] text-[13.5px] leading-[1.55] text-ink-3">{t('funNote')}</p>
                <p className="m-0 max-w-[900px] text-[13.5px] leading-[1.55] text-ink-3">{t('funOld')}</p>
            </div>
            {isError ? <ErrorLine message={t('funError')} /> : null}
            {empty ? <p className="m-0 text-sm text-ink-3">{t('funNone')}</p> : null}
            {!empty && rows.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b border-line">
                                <th className={th}>{t('funColSource')}</th>
                                <th className={cn(th, 'text-end')}>{t('funColRegistered')}</th>
                                {FUNNEL_STAGES.map((stage) => (
                                    <th key={stage} className={cn(th, 'text-end')}>
                                        {t(COLUMN[stage])}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={r.source} className={cn('border-b border-line-soft last:border-b-0', i === 0 && 'bg-fill font-semibold')}>
                                    <td className={td}>
                                        <span className="flex flex-wrap items-center gap-2">
                                            <span>{sourceLabel(r.source, names)}</span>
                                            {r.small ? <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[12px] font-semibold text-warn-fg">{t('funSmall')}</span> : null}
                                        </span>
                                    </td>
                                    <td className={cn(td, 'text-end tabular-nums')}>{r.registered}</td>
                                    {r.steps.map((s) => (
                                        <td key={s.stage} className={cn(td, 'whitespace-nowrap text-end tabular-nums', r.small && 'text-ink-3')}>
                                            {t('funStep', { count: s.count, previous: s.ofPrevious ?? '–', registered: s.ofRegistered ?? '–' })}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : null}
            {anySmall ? <p className="m-0 text-[13px] text-ink-3">{t('funSmallNote', { min: SMALL_COHORT })}</p> : null}
            {!empty && rows.length > 0 ? <p className="m-0 text-[13px] text-ink-3">{t('funPaidNote')}</p> : null}
        </section>
    )
}

// ActiveSubscriptionsCard is how many students have a paid subscription running now and at the end of the period.
function ActiveSubscriptionsCard({ range }: { range: Range }) {
    const t = useTranslations('admin')
    const { data, isError, isPlaceholderData } = useActiveSubscriptions(range)
    const figures = subscriptionFigures(data)
    return (
        <section aria-labelledby="sub-h" aria-busy={!data && !isError} className={cn(card, isPlaceholderData && 'opacity-60')}>
            <h2 id="sub-h" className="m-0 text-lg font-extrabold">
                {t('subTitle')}
            </h2>
            {isError ? <ErrorLine message={t('subError')} /> : null}
            <div className="grid grid-cols-2 gap-3.5">
                <Kpi label={t('subNow')} value={figures?.current} sub={t('subNowSub')} />
                <Kpi label={t('subEnd')} value={figures?.atEnd ?? undefined} sub={t('subEndSub')} />
            </div>
            <p className="m-0 text-[13px] leading-[1.55] text-ink-3">{t('subNote')}</p>
        </section>
    )
}

// AcquisitionCards is the acquisition part of the stats page: where students come from, what they do next, and how
// many pay. It follows the period of the page.
export default function AcquisitionCards({ range }: { range: Range }) {
    return (
        <div className="flex flex-col gap-5">
            <SourcesCard range={range} />
            <FunnelCard range={range} />
            <ActiveSubscriptionsCard range={range} />
        </div>
    )
}
