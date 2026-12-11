'use client'

import { useTranslations } from 'next-intl'
import { usePaymentStats } from '@/hooks/useAdminStats'
import { cn } from '@/lib/cn'
import { causeOf } from './payCodes'
import { Kpi } from './SourcesScreen'
import { share, weekly } from './stats'

const STAGES = ['checkout_error', 'return_failed', 'pending_timeout']
const REASONS = ['provider_unavailable', 'provider_error', 'declined', 'abandoned', 'unknown']

const card = 'flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5'

function Bar({ label, value, max, tone = 'bg-[#F04438]' }: { label: string; value: number; max: number; tone?: string }) {
    return (
        <li className="grid grid-cols-[minmax(120px,1fr)_2fr_auto] items-center gap-4 text-[14.5px]">
            <span className="truncate">{label}</span>
            <span aria-hidden className="h-6 overflow-hidden rounded-lg bg-fill">
                <span className={cn('block h-full rounded-lg', tone)} style={{ width: `${share(value, max)}%` }} />
            </span>
            <strong className="min-w-[56px] text-end tabular-nums">{value}</strong>
        </li>
    )
}

function Breakdown({ id, title, rows, none }: { id: string; title: string; rows: { key: string; label: string; count: number }[]; none: string }) {
    const max = Math.max(1, ...rows.map((r) => r.count))
    return (
        <section aria-labelledby={id} className={card}>
            <h3 id={id} className="m-0 text-lg font-extrabold">
                {title}
            </h3>
            {rows.length === 0 ? <p className="m-0 text-sm text-ink-3">{none}</p> : null}
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {rows.map((r) => (
                    <Bar key={r.key} label={r.label} value={r.count} max={max} />
                ))}
            </ul>
        </section>
    )
}

// PaymentsCard is the payments report of the stats page: how many payments went through or failed, per week, and why
// they failed (the stage and the reason payments-api recorded). It follows the period of the page.
export default function PaymentsCard({ range }: { range: { from: string; to: string } }) {
    const t = useTranslations('admin')
    const { data, isError, isPlaceholderData } = usePaymentStats(range)
    const weeks = weekly([
        data?.days?.map((d) => ({ day: d.day, value: d.completed ?? 0 })),
        data?.days?.map((d) => ({ day: d.day, value: d.failed ?? 0 })),
        data?.days?.map((d) => ({ day: d.day, value: d.abandoned ?? 0 })),
    ])
    const tallest = Math.max(1, ...weeks.flatMap((w) => w.values))
    return (
        <div aria-busy={!data && !isError} className={cn('flex flex-col gap-5', isPlaceholderData && 'opacity-60')}>
            <h2 className="m-0 text-xl font-extrabold">{t('payTitle')}</h2>
            {isError ? (
                <p role="alert" className="m-0 text-sm text-[#B42318]">
                    {t('payError')}
                </p>
            ) : null}
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <Kpi
                    label={t('payRate')}
                    value={data ? (data.success_rate == null ? '–' : `${Math.round(data.success_rate * 100)}%`) : undefined}
                    sub={data && data.success_rate == null ? t('payRateNone') : t('payRateSub')}
                />
                <Kpi label={t('payCompleted')} value={data ? (data.completed ?? 0) : undefined} sub={t('payCompletedSub')} />
                <Kpi label={t('payFailed')} value={data ? (data.failed ?? 0) : undefined} sub={t('payFailedSub')} />
                <Kpi label={t('payAbandoned')} value={data ? (data.abandoned ?? 0) : undefined} sub={t('payAbandonedSub')} />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section aria-labelledby="pay-weeks-h" className={card}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 id="pay-weeks-h" className="m-0 text-lg font-extrabold">
                            {t('payWeeks')}
                        </h3>
                        <span className="flex items-center gap-3 text-[13px] text-ink-2">
                            <span className="flex items-center gap-1.5">
                                <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-ink" />
                                {t('payCompleted')}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-[#F04438]" />
                                {t('payFailed')}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-line-strong" />
                                {t('payAbandoned')}
                            </span>
                        </span>
                    </div>
                    {data && weeks.length === 0 ? <p className="m-0 text-sm text-ink-3">{t('payNone')}</p> : null}
                    <ul className="m-0 flex h-[180px] list-none items-end gap-3 p-0">
                        {weeks.map((w) => (
                            <li key={w.monday} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5 text-center">
                                <span className="sr-only">{t('payWeekLine', { week: w.week, completed: w.values[0], failed: w.values[1], abandoned: w.values[2] })}</span>
                                <span aria-hidden className="flex min-h-0 flex-1 items-end gap-1">
                                    <span className="flex-1 rounded-t-md bg-ink" style={{ height: `${share(w.values[0], tallest)}%` }} />
                                    <span className="flex-1 rounded-t-md bg-[#F04438]" style={{ height: `${share(w.values[1], tallest)}%` }} />
                                    <span className="flex-1 rounded-t-md bg-line-strong" style={{ height: `${share(w.values[2], tallest)}%` }} />
                                </span>
                                <span aria-hidden className="text-[13px] text-ink-3">
                                    {t('weekShort', { week: w.week })}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
                <Breakdown id="pay-stage-h" title={t('payStages')} rows={(data?.by_stage ?? []).map((r) => ({ key: r.stage, label: STAGES.includes(r.stage) ? t(`payStage_${r.stage}`) : r.stage, count: r.count }))} none={t('payNone')} />
                <Breakdown id="pay-reason-h" title={t('payReasons')} rows={(data?.by_reason ?? []).map((r) => ({ key: r.reason, label: REASONS.includes(r.reason) ? t(`payReason_${r.reason}`) : r.reason, count: r.count }))} none={t('payNone')} />
                <Breakdown
                    id="pay-code-h"
                    title={t('payCauses')}
                    rows={(data?.by_code ?? []).map((r) => {
                        const cause = causeOf(r.code)
                        return { key: String(r.code), label: cause ? `${t(`payCause_${cause}`)} (${r.code})` : t('payCodeUnknown', { code: String(r.code) }), count: r.count }
                    })}
                    none={t('payNone')}
                />
            </div>
        </div>
    )
}
