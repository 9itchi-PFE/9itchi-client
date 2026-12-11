'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { useAdminUserMap } from '@/hooks/useAdminUsers'
import { usePaymentFailures, type FailureKind } from '@/hooks/useAdminStats'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import PaymentService from '@/services/PaymentService'
import type { PaymentFailure } from '@/types/plan'
import { REASONS, STAGES } from './payCodes'
import { amountOf, failureCause, failuresCsv, failuresText, shortId, utcOf } from './payFailures'

// CopyId is an id with a small button that copies it.
function CopyId({ value, label }: { value?: string; label: string }) {
    const [done, setDone] = useState(false)
    if (!value) return <>–</>
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value)
            setDone(true)
            setTimeout(() => setDone(false), 1500)
        } catch {
            // No clipboard (insecure page): the id stays selectable.
        }
    }
    return (
        <span className="flex items-center gap-1.5" dir="ltr">
            <code className="max-w-[150px] truncate text-[12.5px]" title={value}>
                {value}
            </code>
            <button type="button" onClick={copy} aria-label={label} className="hit cursor-pointer rounded-md border border-line bg-white px-1.5 text-[11px] font-semibold text-ink-2">
                {done ? '✓' : '⧉'}
            </button>
        </span>
    )
}

const PAGE = 20
const th = 'whitespace-nowrap px-3 py-2 text-start font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-ink-3'
const td = 'px-3 py-2.5 align-top text-[14px]'

// PaymentFailures is the table under the payments card: the payments that failed (or were abandoned) over the period,
// with the student's name read from account-api (the short id when it cannot be read).
export default function PaymentFailures({ range }: { range: { from: string; to: string } }) {
    const t = useTranslations('admin')
    const toast = useToast()
    const locale = useLocale()
    const format = useFormatter()
    const [kind, setKind] = useState<FailureKind>('failed')
    const [limit, setLimit] = useState(PAGE)
    const { data, isError, isPlaceholderData } = usePaymentFailures(range, kind, limit)
    const items = data?.items ?? []
    const total = data?.total ?? items.length
    // Only the students of the rows shown are read (and kept): 20 more at each « voir plus ».
    const users = useAdminUserMap([...new Set(items.map((f) => f.user_id).filter((id): id is string => !!id))])
    // The export covers every row of the kind and period, not only the ones shown.
    const everyRow = async (): Promise<PaymentFailure[]> => {
        if (total <= items.length) return items
        return (await PaymentService.paymentFailures({ ...range, kind, limit: total })).data.items ?? items
    }
    const copyAll = async () => {
        try {
            await navigator.clipboard.writeText(failuresText(await everyRow()))
            toast(t('payFailCopied'))
        } catch {
            toast(t('payFailExportError'))
        }
    }
    const exportCsv = async () => {
        try {
            const url = URL.createObjectURL(new Blob([failuresCsv(await everyRow())], { type: 'text/csv;charset=utf-8' }))
            const a = document.createElement('a')
            a.href = url
            a.download = `flouci-${kind}-${range.from}_${range.to}.csv`
            a.click()
            URL.revokeObjectURL(url)
        } catch {
            toast(t('payFailExportError'))
        }
    }
    const pick = (k: FailureKind) => {
        setKind(k)
        setLimit(PAGE)
    }
    return (
        <section aria-labelledby="pay-fail-h" className={cn('flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5', isPlaceholderData && 'opacity-60')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 id="pay-fail-h" className="m-0 text-lg font-extrabold">
                    {t('payFailTitle')}
                </h3>
                <Segmented
                    label={t('payFailKind')}
                    value={kind}
                    onChange={pick}
                    itemClassName="px-3 h-9 text-[14px]"
                    options={[
                        { value: 'failed', label: t('payKindFailed') },
                        { value: 'abandoned', label: t('payKindAbandoned') },
                        { value: 'all', label: t('payKindAll') },
                    ]}
                />
            </div>
            {items.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                    <Button variant="secondary" size="sm" onClick={copyAll}>
                        {t('payFailCopy')}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={exportCsv}>
                        {t('payFailCsv')}
                    </Button>
                    <span className="self-center text-[12.5px] text-ink-3">{t('payFailNoPii')}</span>
                </div>
            ) : null}
            {isError ? (
                <p role="alert" className="m-0 text-sm text-[#B42318]">
                    {t('payFailError')}
                </p>
            ) : null}
            {data && items.length === 0 ? <p className="m-0 text-sm text-ink-3">{t('payFailNone')}</p> : null}
            {items.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b border-line">
                                <th className={th}>{t('payColDate')}</th>
                                <th className={th}>{t('payColStudent')}</th>
                                <th className={th}>{t('payColPlan')}</th>
                                <th className={th}>{t('payColFlouci')}</th>
                                <th className={th}>{t('payColTracking')}</th>
                                <th className={cn(th, 'text-end')}>{t('payColAmount')}</th>
                                <th className={th}>{t('payColCause')}</th>
                                <th className={th}>{t('payColStage')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((f, i) => {
                                const user = f.user_id ? users.get(f.user_id) : undefined
                                const c = failureCause(f)
                                const cause = c.cause ? t(`payCause_${c.cause}`) : c.reason ? (REASONS.includes(c.reason) ? t(`payReason_${c.reason}`) : c.reason) : c.code ? t('payCodeUnknown', { code: c.code }) : '–'
                                const when = f.created_at ? new Date(f.created_at) : null
                                return (
                                    <tr key={f.id ?? i} className="border-b border-line-soft last:border-b-0">
                                        <td
                                            className={cn(td, 'whitespace-nowrap tabular-nums')}
                                            dir="ltr"
                                            title={when && !Number.isNaN(when.getTime()) ? `${t('payTunisTime')}: ${format.dateTime(when, { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Africa/Tunis' })}` : undefined}
                                        >
                                            {utcOf(f.created_at) ? `${utcOf(f.created_at)} UTC` : '–'}
                                        </td>
                                        <td className={td}>
                                            {f.user_id ? (
                                                <Link href={`/admin/users/${f.user_id}`} className="flex flex-col text-ink no-underline hover:text-violet">
                                                    <strong className="font-semibold">{user?.name || shortId(f.user_id)}</strong>
                                                    {user?.email ? <span className="text-[13px] text-ink-3">{user.email}</span> : null}
                                                </Link>
                                            ) : (
                                                '–'
                                            )}
                                        </td>
                                        <td className={td}>{f.plan_name || '–'}</td>
                                        <td className={td}>
                                            <CopyId value={f.provider_ref} label={t('payCopyId')} />
                                        </td>
                                        <td className={td}>
                                            <CopyId value={f.id} label={t('payCopyId')} />
                                        </td>
                                        <td className={cn(td, 'whitespace-nowrap text-end tabular-nums')} dir="ltr">
                                            {amountOf(f.amount_millimes, locale)}
                                        </td>
                                        <td className={td} title={f.detail || undefined}>
                                            <span className="block">{cause}</span>
                                            {f.method ? <small className="block text-[12px] text-ink-3">{f.method}</small> : null}
                                            {f.detail ? <small className="block max-w-[260px] truncate text-[12px] text-ink-3">{f.detail}</small> : null}
                                        </td>
                                        <td className={td}>{f.stage ? (STAGES.includes(f.stage) ? t(`payStage_${f.stage}`) : f.stage) : '–'}</td>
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
