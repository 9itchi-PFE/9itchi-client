'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { dinars } from '@/components/billing/billing'
import { inputClass } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { useStudentDiscount } from '@/hooks/useAdminPlans'
import { cn } from '@/lib/cn'
import type { Plan, PromoCode } from '@/types/plan'
import { estimate, promoState } from './plans'

// PriceSimulator shows what each paid plan would cost a student with a promo code and/or the student discount, so the
// admin can check a code before students see it. Read-only: nothing is saved.
export default function PriceSimulator({ plans, promos }: { plans: Plan[]; promos: PromoCode[] }) {
    const t = useTranslations('admin')
    const locale = useLocale()
    const student = useStudentDiscount().data?.percent ?? 0
    const [id, setId] = useState('')
    const now = new Date()
    const usable = promos.filter((p) => promoState(p, now) === 'active')
    const promo = usable.find((p) => p.id === id) ?? null
    const paid = plans.filter((p) => p.active && p.price > 0)
    if (!paid.length) return null

    const money = (v: number | null) => (v === null ? '–' : t('simMoney', { value: dinars(v, locale) }))
    const head = 'text-start text-[13px] font-semibold text-ink-3'
    return (
        <section aria-labelledby="sim-h" className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                    <h2 id="sim-h" className="m-0 text-xl font-extrabold">
                        {t('simTitle')}
                    </h2>
                    <p className="m-0 max-w-[640px] text-[14px] leading-[1.5] text-ink-3">{t('simIntro', { percent: student })}</p>
                </div>
                <label className="flex min-w-[220px] flex-col gap-1.5 text-[13.5px] font-medium text-ink-2">
                    {t('simCode')}
                    <Select value={id} onChange={(e) => setId(e.target.value)} className={inputClass}>
                        <option value="">{t('simNoCode')}</option>
                        {usable.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.code} · {p.type === 'percentage' ? t('offPercent', { value: p.value }) : t('offFixed', { value: dinars(p.value, locale) })}
                            </option>
                        ))}
                    </Select>
                </label>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-[14.5px]">
                    <thead>
                        <tr className="border-b border-line-soft">
                            <th scope="col" className={cn(head, 'py-2.5')}>
                                {t('simPlan')}
                            </th>
                            <th scope="col" className={head}>
                                {t('simPrice')}
                            </th>
                            <th scope="col" className={head}>
                                {t('simWithCode')}
                            </th>
                            <th scope="col" className={head}>
                                {t('simWithStudent', { percent: student })}
                            </th>
                            <th scope="col" className={head}>
                                {t('simWithBoth')}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {paid.map((p) => {
                            const e = estimate(p, promo, student)
                            const note = promo && e.code === null ? (p.sale ? t('simInSale') : t('simNotForPlan')) : ''
                            const best = e.both ?? e.code ?? e.student
                            return (
                                <tr key={p.id} className="border-b border-line-soft last:border-0">
                                    <th scope="row" className="py-3 text-start font-semibold">
                                        {p.name}
                                    </th>
                                    <td className="tabular-nums">{money(e.price)}</td>
                                    <td className="tabular-nums">
                                        {money(e.code)}
                                        {note ? <span className="block text-[12.5px] text-ink-3">{note}</span> : null}
                                    </td>
                                    <td className="tabular-nums">{money(e.student)}</td>
                                    <td className={cn('tabular-nums', best !== null && best === e.both && 'font-bold')}>{money(e.both)}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
