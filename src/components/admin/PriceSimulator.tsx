'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { dinars } from '@/components/billing/billing'
import { Button } from '@/components/ui/Button'
import { Field, inputClass } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useSaveStudentDiscount, useStudentDiscount } from '@/hooks/useAdminPlans'
import { cn } from '@/lib/cn'
import type { Plan, PromoCode } from '@/types/plan'
import { apiError } from './SourcesScreen'
import { estimate, promoState } from './plans'

export type PromoDraft = { type: 'percentage' | 'fixed'; value: number }

const CUSTOM = 'custom'

// PriceSimulator is a what-if tool: pick a real promo code or type a new one, switch the code and the student discount
// on or off, change their values, and see what each paid plan would cost. Nothing is saved until the admin presses
// "Create this code" (opens the new-code form filled in) or "Save as student discount".
export default function PriceSimulator({ plans, promos, onCreate }: { plans: Plan[]; promos: PromoCode[]; onCreate: (draft: PromoDraft) => void }) {
    const t = useTranslations('admin')
    const locale = useLocale()
    const toast = useToast()
    const student = useStudentDiscount()
    const saveStudent = useSaveStudentDiscount()
    const [codeOn, setCodeOn] = useState(true)
    const [studentOn, setStudentOn] = useState(true)
    const [pick, setPick] = useState('')
    const [type, setType] = useState<PromoDraft['type']>('percentage')
    const [value, setValue] = useState('10')
    const [pct, setPct] = useState<string | null>(null)
    const now = new Date()
    const usable = promos.filter((p) => promoState(p, now) === 'active')
    const paid = plans.filter((p) => p.active && p.price > 0)
    if (!paid.length) return null

    const custom = pick === CUSTOM
    const typed = Number(value.replace(',', '.'))
    const typedOk = Number.isFinite(typed) && (type === 'percentage' ? typed >= 1 && typed <= 100 : typed > 0)
    const real = usable.find((p) => p.id === pick) ?? null
    const promo = !codeOn ? null : custom ? (typedOk ? { type, value: typed, plan_ids: [] as string[] } : null) : real
    const saved = student.data?.percent ?? 0
    const pctText = pct ?? String(saved)
    const typedPct = Number(pctText)
    const pctOk = Number.isInteger(typedPct) && typedPct >= 0 && typedPct <= 100
    const studentPercent = studentOn && pctOk ? typedPct : 0

    const money = (v: number | null) => (v === null ? '–' : t('simMoney', { value: dinars(v, locale) }))
    const head = 'text-start text-[13px] font-semibold text-ink-3'
    const check = 'flex min-h-11 w-fit cursor-pointer items-center gap-2 text-[14px] font-medium text-ink-2'
    const setStudent = () => {
        if (!student.data || !pctOk || !window.confirm(t('simSetStudentConfirm', { percent: typedPct }))) return
        saveStudent.mutate(
            { percent: typedPct, domains: student.data.domains },
            { onSuccess: () => (setPct(null), toast(t('studentSaved'))), onError: (e) => toast(apiError(e) ?? t('stateError')) },
        )
    }
    return (
        <section aria-labelledby="sim-h" className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5">
            <div className="flex flex-col gap-1">
                <h2 id="sim-h" className="m-0 text-xl font-extrabold">
                    {t('simTitle')}
                </h2>
                <p className="m-0 max-w-[720px] text-[14px] leading-[1.5] text-ink-3">{t('simIntro')}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <fieldset className="m-0 flex flex-col gap-2.5 rounded-2xl border border-line p-4">
                    <legend className="px-1 text-[13px] font-semibold text-ink-3">{t('simCodeGroup')}</legend>
                    <label className={check}>
                        <input type="checkbox" className="h-4 w-4 accent-ink" checked={codeOn} onChange={(e) => setCodeOn(e.target.checked)} />
                        {t('simUseCode')}
                    </label>
                    <div className={cn('flex flex-col gap-3', !codeOn && 'pointer-events-none opacity-50')}>
                        <label className="flex flex-col gap-1.5 text-[13.5px] font-medium text-ink-2">
                            {t('simCode')}
                            <Select value={pick} onChange={(e) => setPick(e.target.value)} className={inputClass} disabled={!codeOn}>
                                <option value="">{t('simNoCode')}</option>
                                {usable.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.code} ·{' '}
                                        {p.type === 'percentage' ? t('offPercent', { value: p.value }) : t('offFixed', { value: dinars(p.value, locale) })}
                                    </option>
                                ))}
                                <option value={CUSTOM}>{t('simCustom')}</option>
                            </Select>
                        </label>
                        {custom ? (
                            <div className="grid grid-cols-2 gap-3">
                                <label className="flex flex-col gap-1.5 text-[13.5px] font-medium text-ink-2">
                                    {t('pType')}
                                    <Select
                                        value={type}
                                        onChange={(e) => setType(e.target.value as PromoDraft['type'])}
                                        className={inputClass}
                                        disabled={!codeOn}
                                    >
                                        <option value="percentage">{t('pPercent')}</option>
                                        <option value="fixed">{t('pFixed')}</option>
                                    </Select>
                                </label>
                                <Field
                                    label={t('pValue')}
                                    inputMode="decimal"
                                    dir="ltr"
                                    value={value}
                                    disabled={!codeOn}
                                    onChange={(e) => setValue(e.target.value)}
                                />
                            </div>
                        ) : null}
                        {custom ? (
                            <Button variant="secondary" size="sm" className="self-start" disabled={!typedOk} onClick={() => onCreate({ type, value: typed })}>
                                {t('simCreate')}
                            </Button>
                        ) : null}
                    </div>
                </fieldset>
                <fieldset className="m-0 flex flex-col gap-2.5 rounded-2xl border border-line p-4">
                    <legend className="px-1 text-[13px] font-semibold text-ink-3">{t('simStudentGroup')}</legend>
                    <label className={check}>
                        <input type="checkbox" className="h-4 w-4 accent-ink" checked={studentOn} onChange={(e) => setStudentOn(e.target.checked)} />
                        {t('simUseStudent')}
                    </label>
                    <div className={cn('flex flex-col gap-3', !studentOn && 'pointer-events-none opacity-50')}>
                        <Field
                            label={t('simStudentPercent', { saved })}
                            inputMode="numeric"
                            dir="ltr"
                            value={pctText}
                            disabled={!studentOn}
                            onChange={(e) => setPct(e.target.value)}
                        />
                        {pctOk && typedPct !== saved ? (
                            <Button variant="secondary" size="sm" className="self-start" disabled={saveStudent.isPending} onClick={setStudent}>
                                {t('simSetStudent', { percent: typedPct })}
                            </Button>
                        ) : null}
                        {!pctOk ? <span className="text-[13px] text-[#B42318]">{t('studentPercentBad')}</span> : null}
                    </div>
                </fieldset>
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
                                {t('simWithStudent', { percent: studentPercent })}
                            </th>
                            <th scope="col" className={head}>
                                {t('simWithBoth')}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {paid.map((p) => {
                            const e = estimate(p, promo, studentPercent)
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
