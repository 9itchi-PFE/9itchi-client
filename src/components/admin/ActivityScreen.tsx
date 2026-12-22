'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useFormatter, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { useActiveSubscribers, useActivityOverview } from '@/hooks/useAdminActivity'
import { cn } from '@/lib/cn'
import { filterByPlan, isPaid, loginWithoutActivity, neverActive, planCounts, sortActivity, subscribersById, type ActivitySort, type PlanFilter } from './activity'
import { ActivityBadge, PlanPill, useWhen } from './ActivityParts'
import StudentsTabs from './StudentsTabs'

const LIMIT = 200
const WINDOWS = [7, 30, 90] as const
const cols = 'grid grid-cols-[1.6fr_1.3fr_1.3fr_.7fr_.8fr_1.4fr] items-center gap-3 px-4'

// ActivityScreen is « Étudiants — activité »: every student with what they really did (account-api
// GET /admin/activity/overview), the latest activity first, sortable, with the ones who signed in but never did anything
// highlighted. Free / paid comes from payments-api's one list of running subscriptions (Free = not in it); when that
// list cannot be read, the filter and the pills are hidden rather than labelling everyone Free.
export default function ActivityScreen() {
    const t = useTranslations('admin')
    const format = useFormatter()
    const when = useWhen()
    const [days, setDays] = useState<number>(30)
    const [page, setPage] = useState(1)
    const [sort, setSort] = useState<ActivitySort>('last_active')
    const [onlyIdle, setOnlyIdle] = useState(false)
    const [plan, setPlan] = useState<PlanFilter>('all')
    const { data, isLoading, isError, isPlaceholderData } = useActivityOverview(days, page, LIMIT)
    const subscribers = useActiveSubscribers()
    // Free is "not in the list": only trusted once the list is read.
    const planKnown = !!subscribers.data
    const bySub = subscribersById(subscribers.data?.items)
    const last = Math.max(1, Math.ceil((data?.total ?? 0) / LIMIT))
    const sorted = sortActivity(data?.items ?? [], sort)
    const idle = onlyIdle ? sorted.filter((r) => loginWithoutActivity(r.last_login_at, r.last_active_at)) : sorted
    const rows = planKnown ? filterByPlan(idle, plan, bySub) : idle
    const counts = data && planKnown ? planCounts(data.items, bySub) : null
    return (
        <div className="mx-auto flex max-w-[1376px] flex-col gap-6 px-8 pb-16 pt-6 md:px-[60px]">
            <div className="flex flex-col gap-2">
                <h1 className="m-0 font-display text-[40px] font-extrabold leading-[1.05] tracking-tightish">{t('actTitle')}</h1>
                <p className="m-0 max-w-[760px] text-base leading-[1.55] text-ink-3">{t('actSubtitle')}</p>
            </div>
            <StudentsTabs current="activity" />
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-end gap-4">
                    <Segmented
                        label={t('actWindow')}
                        role="radiogroup"
                        value={String(days)}
                        onChange={(v) => {
                            setDays(Number(v))
                            setPage(1)
                        }}
                        itemClassName="px-4 h-10 text-[15px]"
                        options={WINDOWS.map((d) => ({ value: String(d), label: t('actDays', { count: d }) }))}
                    />
                    <Segmented
                        label={t('studentsFilter')}
                        role="radiogroup"
                        value={onlyIdle ? 'idle' : 'all'}
                        onChange={(v) => setOnlyIdle(v === 'idle')}
                        itemClassName="px-4 h-10 text-[15px]"
                        options={[
                            { value: 'all', label: t('studentsAll') },
                            { value: 'idle', label: t('actLoginOnly'), title: t('actLoginOnlyTip') },
                        ]}
                    />
                    {planKnown ? (
                        <Segmented
                            label={t('planFilter')}
                            role="radiogroup"
                            value={plan}
                            onChange={setPlan}
                            itemClassName="px-4 h-10 text-[15px]"
                            options={[
                                { value: 'all', label: t('planFilterAll'), title: t('planFilterTip') },
                                { value: 'free', label: t('planFreeOnly'), title: t('planFilterTip') },
                                { value: 'paid', label: t('planPaidOnly'), title: t('planFilterTip') },
                            ]}
                        />
                    ) : null}
                </div>
                <Segmented
                    label={t('actSortBy')}
                    role="radiogroup"
                    value={sort}
                    onChange={setSort}
                    itemClassName="px-4 h-10 text-[15px]"
                    options={[
                        { value: 'last_active', label: t('colLastActive') },
                        { value: 'active_days', label: t('colActiveDays') },
                        { value: 'interactions', label: t('colInteractions') },
                    ]}
                />
            </div>
            <section aria-labelledby="activity-h" className="flex flex-col gap-4 rounded-[22px] border-[1.5px] border-ink bg-white p-5 shadow-card">
                <div className="flex flex-col gap-1">
                    <h2 id="activity-h" className="m-0 text-xl font-extrabold">
                        {data ? t('studentsCount', { count: data.total }) : t('actTitle')}
                    </h2>
                    <p className="m-0 text-[13.5px] leading-[1.55] text-ink-3">{t('actTipDiff')}</p>
                    {data && data.total > LIMIT ? <p className="m-0 text-[13.5px] text-ink-3">{t('actSortNote', { count: LIMIT })}</p> : null}
                    {counts ? (
                        <p data-testid="plan-counts" className="m-0 text-[14px] font-semibold tabular-nums">
                            {t('planCounts', counts)}
                        </p>
                    ) : null}
                    {subscribers.isError ? (
                        <p role="note" className="m-0 text-[13.5px] text-ink-3">
                            {t('planUnavailable')}
                        </p>
                    ) : null}
                </div>
                <div role="table" aria-labelledby="activity-h" aria-busy={isPlaceholderData} className={cn('overflow-x-auto', isPlaceholderData && 'opacity-60')}>
                    <div role="row" className={cn(cols, 'min-w-[1000px] rounded-[10px] bg-fill-3 py-2.5 text-[13px] font-semibold text-ink-3')}>
                        <span role="columnheader">{t('colStudent')}</span>
                        <span role="columnheader" title={t('actTipDiff')}>
                            {t('colLastLogin')}
                        </span>
                        <span role="columnheader" title={t('actTipDiff')}>
                            {t('colLastActive')}
                        </span>
                        <span role="columnheader">{t('colActiveDays')}</span>
                        <span role="columnheader">{t('colInteractions')}</span>
                        <span role="columnheader">{t('colLastPage')}</span>
                    </div>
                    {isLoading ? <div className="sk m-4 h-12 rounded-lg" /> : null}
                    {isError ? <p className="m-0 px-4 py-6 text-sm text-[#B42318]">{t('actError')}</p> : null}
                    {data && rows.length === 0 ? (
                        <p className="m-0 px-4 py-6 text-sm text-ink-3">
                            {planKnown && plan !== 'all' ? t('planNoMatch') : onlyIdle ? t('actNoMatch') : t('studentsNone')}
                        </p>
                    ) : null}
                    {rows.map((r) => (
                        <div
                            role="row"
                            key={r.id}
                            data-idle={neverActive(r) ? 'true' : undefined}
                            className={cn(cols, 'min-w-[1000px] border-b border-line-soft py-3.5 text-[14.5px]', neverActive(r) && 'bg-[#FFFAEB]')}
                        >
                            <span role="cell" className="min-w-0">
                                <Link href={`/admin/users/${r.id}`} className="block truncate font-bold text-ink no-underline hover:text-violet">
                                    <bdi>{r.name || '–'}</bdi>
                                </Link>
                                <span dir="ltr" className="block truncate text-start text-xs text-ink-3">
                                    {r.email}
                                </span>
                                {planKnown ? <PlanPill paid={isPaid(r.id, bySub)} name={bySub.get(r.id)?.plan_name} className="mt-1" /> : null}
                            </span>
                            <span role="cell">{when(r.last_login_at)}</span>
                            <span role="cell" className="flex min-w-0 flex-col items-start gap-1">
                                <span>{r.last_active_at ? when(r.last_active_at) : t('actNever')}</span>
                                <ActivityBadge lastLogin={r.last_login_at} lastActive={r.last_active_at} />
                            </span>
                            <span role="cell" className="tabular-nums">
                                {format.number(r.active_days)}
                            </span>
                            <span role="cell" className="tabular-nums">
                                {format.number(r.interactions)}
                            </span>
                            <span role="cell" dir="ltr" className="min-w-0 truncate text-start" title={r.last_page}>
                                {r.last_page || '–'}
                            </span>
                        </div>
                    ))}
                </div>
                {data && last > 1 ? (
                    <nav aria-label={t('studentsPages')} className="flex items-center justify-end gap-3">
                        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                            {t('pagePrev')}
                        </Button>
                        <span className="text-[13.5px] tabular-nums text-ink-3">{t('pageOf', { page, pages: last })}</span>
                        <Button variant="secondary" size="sm" disabled={page >= last} onClick={() => setPage(page + 1)}>
                            {t('pageNext')}
                        </Button>
                    </nav>
                ) : null}
            </section>
        </div>
    )
}
