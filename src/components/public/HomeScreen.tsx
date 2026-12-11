'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { ButtonLink } from '@/components/ui/Button'
import { usePlans } from '@/hooks/usePlans'
import { cn } from '@/lib/cn'
import { Icon } from '@/components/ui/icons'
import type { PublicFacet } from '@/types/job'
import type { Plan } from '@/types/plan'
import { BookTile, CityCard } from './tiles'
import PublicHeader, { PublicFooter } from './PublicHeader'

const FAQ = [1, 2, 3, 4] as const
const section = 'mx-auto box-border w-full max-w-[1200px] px-4 sm:px-8'

// freeApplications is how many applications the plan of a student with no subscription sends (Free plan in
// payments-api, set in the admin); 0 until /plans answers, so nothing free is promised before it does.
export function freeApplications(plans: Plan[] | undefined): number {
    return plans?.find((p) => p.price <= 0)?.quotas?.free_applications ?? 0
}

// HomeScreen is the public home page (screen 7.1): what 9itchi does, the board in numbers (open offers, PFE books)
// and the common questions. The prices stay off the home page (the plans show on how it works and once signed in).
export type HomeExplore = { cities: PublicFacet[]; away: PublicFacet[]; books: PublicFacet[] }

export default function HomeScreen({ board, explore }: { board?: { offers: number; books: number } | null; explore?: HomeExplore | null }) {
    const t = useTranslations('public')
    const plans = usePlans()
    const count = freeApplications(plans.data?.items)
    return (
        <div className="min-h-screen min-h-dvh bg-page">
            <PublicHeader />
            <main className="flex flex-col gap-20 pb-20 pt-10 sm:gap-24 sm:pt-16">
                <section className={cn(section, 'grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]')}>
                    <div className="flex flex-col gap-6">
                        <h1 className="m-0 font-display text-[40px] font-extrabold leading-[1.02] tracking-tightish sm:text-[60px]">
                            {t('heroTitle')} <span className="rounded-xl bg-lime px-2">{t('heroTitleEnd')}</span>
                        </h1>
                        {board && board.offers > 0 ? (
                            <ul aria-label={t('boardLabel')} className="m-0 flex list-none flex-wrap gap-2 p-0">
                                <li className="rounded-full border border-ink bg-white px-3.5 py-1.5 text-[14px] font-semibold">
                                    {t('boardOffers', { count: board.offers })}
                                </li>
                                {board.books > 0 ? (
                                    <li className="rounded-full border border-ink bg-white px-3.5 py-1.5 text-[14px] font-semibold">
                                        {t('boardBooks', { count: board.books })}
                                    </li>
                                ) : null}
                                <li className="rounded-full bg-fill px-3.5 py-1.5 text-[14px] font-semibold text-ink-2">{t('boardDaily')}</li>
                            </ul>
                        ) : null}
                        <p className="m-0 max-w-[560px] text-lg leading-relaxed text-ink-2">{t('heroText')}</p>
                        <div className="flex flex-wrap gap-3">
                            <ButtonLink href="/auth/signup" data-track-label="hero_signup" size="lg">
                                {t('heroCta')}
                            </ButtonLink>
                            <ButtonLink href="/auth/signin" size="lg" variant="secondary" data-track="cta_click" data-track-label="hero_signin">
                                {t('heroSecondary')}
                            </ButtonLink>
                        </div>
                        <span className="text-sm text-ink-3">{t('heroNote')}</span>
                    </div>
                    {/* An illustration of what the student gets: an offer that fits, an application opened. */}
                    <div aria-hidden className="relative hidden min-h-[300px] lg:block">
                        <div className="absolute start-0 top-2 flex w-[340px] flex-col gap-2 rounded-2xl border border-line-soft bg-white p-5 shadow-paper">
                            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[.08em] text-ink-4">{t('demoLabel')}</span>
                            <span className="text-sm text-ink-3">{t('demoCompany')}</span>
                            <strong className="text-[17px]">{t('demoTitle')}</strong>
                            <span className="flex gap-2">
                                <span className="rounded-full bg-lime px-2.5 py-1 text-[13px] font-semibold">{t('demoFit')}</span>
                                <span className="rounded-full bg-fill px-2.5 py-1 text-[13px] font-semibold text-ink-2">{t('demoPay')}</span>
                            </span>
                        </div>
                        <div className="absolute bottom-0 end-0 flex w-[300px] flex-col gap-1.5 rounded-2xl border-[1.5px] border-ink bg-white p-5 shadow-card">
                            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[.08em] text-ink-3">{t('demoAppLabel')}</span>
                            <strong className="text-[17px]">{t('demoAppTitle')}</strong>
                            <span className="text-sm text-ink-3">{t('demoAppText')}</span>
                        </div>
                    </div>
                </section>

                {explore && (explore.cities.length || explore.books.length) ? <Explore data={explore} /> : null}

                <section aria-labelledby="faq-h" className={cn(section, 'flex max-w-[860px] flex-col gap-4')}>
                    <h2 id="faq-h" className="m-0 font-display text-[32px] font-extrabold sm:text-[40px]">
                        {t('faqTitle')}
                    </h2>
                    {FAQ.filter((n) => n !== 1 || count > 0).map((n) => (
                        <details key={n} className="group rounded-2xl border border-line-soft bg-white px-5 py-4">
                            <summary className="hit cursor-pointer list-none text-base font-semibold marker:hidden">{t(`q${n}`)}</summary>
                            <p className="m-0 mt-3 text-[15px] leading-relaxed text-ink-2">{t(`a${n}`, { count })}</p>
                        </details>
                    ))}
                </section>
            </main>
            <PublicFooter />
        </div>
    )
}

// Explore is the home page's way into the board, drawn like the cities and companies pages: the cities with the most
// offers (with remote work and abroad), then the fullest PFE books, each a link to its own page.
function Explore({ data }: { data: HomeExplore }) {
    const t = useTranslations('public.explore')
    const more = 'hit inline-flex items-center gap-1 text-[15px] font-semibold text-violet no-underline hover:underline'
    return (
        <section aria-labelledby="explore-h" className={cn(section, 'flex flex-col gap-10')}>
            <h2 id="explore-h" className="sr-only">
                {t('title')}
            </h2>
            {data.cities.length ? (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                        <div className="flex flex-col gap-1">
                            <h3 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('citiesTitle')}</h3>
                            <p className="m-0 text-[14.5px] text-ink-3">{t('citiesText')}</p>
                        </div>
                        <Link href="/offres/villes" className={more}>
                            {t('allCities')} <span className="inline-block rtl:-scale-x-100">→</span>
                        </Link>
                    </div>
                    <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
                        {data.cities.map((c, i) => (
                            <li key={c.slug}>
                                <CityCard city={c} rank={i + 1} detail={t('offers', { count: c.count })} cta={t('seeOffers')} />
                            </li>
                        ))}
                    </ul>
                    {data.away.length ? (
                        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                            {data.away.map((c) => (
                                <li key={c.slug}>
                                    <Link
                                        href={`/offres/ville/${c.slug}`}
                                        className="hit inline-flex items-center gap-1.5 rounded-full border border-[#DAD3FF] bg-[#F7F6FF] px-3.5 py-1.5 text-[14px] font-semibold text-ink no-underline hover:border-violet"
                                    >
                                        <Icon name={c.slug === 'teletravail' ? 'place' : 'pin'} size={15} className="text-violet" />
                                        {t(c.slug === 'teletravail' ? 'remote' : 'abroad', { count: c.count })}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            ) : null}
            {data.books.length ? (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                        <div className="flex flex-col gap-1">
                            <h3 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('booksTitle')}</h3>
                            <p className="m-0 text-[14.5px] text-ink-3">{t('booksText')}</p>
                        </div>
                        <Link href="/offres/entreprises" className={more}>
                            {t('allCompanies')} <span className="inline-block rtl:-scale-x-100">→</span>
                        </Link>
                    </div>
                    <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
                        {data.books.map((c, i) => (
                            <li key={c.slug}>
                                <BookTile company={c} index={i} detail={t('topics', { count: c.books ?? 0 })} />
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </section>
    )
}
