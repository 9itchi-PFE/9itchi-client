import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { PublicOffers } from '@/types/job'
import CompanyFinder from './CompanyFinder'
import PublicHeader, { PublicFooter } from './PublicHeader'

const FEATURED = 4
const TINTS = ['bg-lime', 'bg-[#EEEBFF]', 'bg-[#FFE9D6]', 'bg-[#DDF4FF]']

// CompaniesPage is /offres/entreprises: every company with open offers, the PFE books with the most topics first,
// then the searchable grid. Drawn on the server so search engines follow every company link.
export default async function CompaniesPage({ data }: { data: PublicOffers | null }) {
    const t = await getTranslations('public.companies')
    const tl = await getTranslations('public.list')
    const format = await getFormatter()
    const companies = data?.companies ?? []
    const featured = companies
        .filter((c) => (c.books ?? 0) > 0)
        .sort((a, b) => (b.books ?? 0) - (a.books ?? 0))
        .slice(0, FEATURED)

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader active="companies" cities={data?.cities} companies={companies} />
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-10 px-4 pb-20 pt-8 sm:px-8">
                <section className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                    <div className="flex flex-col gap-3">
                        <nav aria-label={t('crumbs')} className="text-sm font-semibold text-ink-3">
                            <Link href="/offres" className="hit text-ink-3 no-underline hover:text-ink">
                                {tl('offers')}
                            </Link>
                            <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
                                ›
                            </span>
                            <span aria-current="page" className="text-ink">
                                {t('crumb')}
                            </span>
                        </nav>
                        <h1 className="m-0 font-display text-[34px] font-extrabold leading-[1.02] tracking-[-0.02em] sm:text-[52px]">{t('title')}</h1>
                        <p className="m-0 max-w-[620px] text-[16.5px] leading-relaxed text-ink-2">{t('intro')}</p>
                    </div>
                    {data ? (
                        <dl className="m-0 grid grid-cols-3 gap-3">
                            <Stat value={format.number(companies.length)} label={t('statCompanies')} accent />
                            {data.books != null ? <Stat value={format.number(data.books)} label={t('statBooks')} /> : null}
                            <Stat value={format.number(data.all_total ?? data.total)} label={t('statTopics')} />
                        </dl>
                    ) : null}
                </section>

                {!data ? (
                    <section className="flex flex-col gap-2 rounded-[20px] border border-line-soft bg-white p-6">
                        <h2 className="m-0 text-lg font-extrabold">{tl('errorTitle')}</h2>
                        <p className="m-0 text-[15px] text-ink-2">{tl('errorText')}</p>
                    </section>
                ) : (
                    <>
                        {featured.length ? (
                            <section className="flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <h2 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('booksTitle')}</h2>
                                    <p className="m-0 text-[14.5px] text-ink-3">{t('booksText')}</p>
                                </div>
                                <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
                                    {featured.map((c, i) => (
                                        <li key={c.slug}>
                                            <Link
                                                href={`/offres/entreprise/${c.slug}`}
                                                className="flex h-full flex-col overflow-hidden rounded-[18px] border border-line-soft bg-white text-ink no-underline hover:border-ink"
                                            >
                                                <span className={cn('relative flex h-[130px] items-end p-4', TINTS[i % TINTS.length])}>
                                                    <span
                                                        aria-hidden
                                                        className="absolute end-4 top-4 flex h-[100px] w-[76px] flex-col gap-1.5 rounded-md bg-white p-2.5 shadow-[4px_4px_0_theme(colors.ink)] blur-[1.5px]"
                                                    >
                                                        <span className="h-3 rounded-sm bg-ink" />
                                                        <span className="h-1 bg-line-strong" />
                                                        <span className="h-1 w-3/4 bg-line-strong" />
                                                        <span className="mt-1 h-8 bg-[#EEEBFF]" />
                                                    </span>
                                                    <CompanyBadge company={c.name} size={52} />
                                                </span>
                                                <span className="flex flex-col gap-1 p-4">
                                                    <b className="text-[17px]">{c.name}</b>
                                                    <span className="text-[13.5px] text-ink-3">{t('bookTopics', { count: c.books ?? 0 })}</span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}

                        <section className="flex flex-col gap-4">
                            <h2 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('allTitle')}</h2>
                            <CompanyFinder items={companies} />
                        </section>

                        <section className="flex flex-col items-start gap-4 rounded-[22px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:p-8">
                            <span className="flex flex-col gap-1.5 sm:me-auto">
                                <b className="font-display text-[22px] sm:text-[26px]">{t('missingTitle')}</b>
                                <span className="text-[15px] text-white/75">{t('missingText')}</span>
                            </span>
                            <ButtonLink href="/auth/signup" className="bg-lime text-ink hover:bg-lime hover:text-ink">
                                {t('missingCta')}
                            </ButtonLink>
                        </section>
                    </>
                )}
            </main>
            <PublicFooter />
        </div>
    )
}

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
    return (
        <div
            className={cn('flex flex-col-reverse justify-end gap-1 rounded-2xl border p-4 sm:p-5', accent ? 'border-ink bg-lime' : 'border-line-soft bg-white')}
        >
            <dt className={cn('text-[13.5px]', accent ? 'text-ink' : 'text-ink-3')}>{label}</dt>
            <dd className="m-0 font-display text-[26px] font-extrabold leading-none sm:text-[32px]">{value}</dd>
        </div>
    )
}
