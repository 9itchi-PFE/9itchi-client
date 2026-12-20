import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { cityOf, slug } from '@/lib/slug'
import type { PublicFilters, PublicOffers } from '@/types/job'
import { FilterBar, Results } from './listParts'
import { CtaNote, GoogleCta, StickyCta } from './GoogleCta'
import type { ListKind } from './listPaths'
import { TunisiaMap } from './maps/OfferMaps'
import { GOVERNORATES } from './maps/points'
import OfferList from './OfferList'
import PublicHeader, { PublicFooter } from './PublicHeader'

const OTHERS = 4
const SKILLS = 6

// CompanyPage is /offres/entreprise/<slug>: the company with its PFE book (shown blurred, read with an account), its
// open topics with the filters, the skills it asks most, where it is, then other companies with a PFE book.
export default async function CompanyPage({ list, data, filters }: { list: ListKind; data: PublicOffers | null; filters: PublicFilters }) {
    if (list.kind !== 'company' || !data) return <OfferList list={list} data={data} filters={filters} />
    const t = await getTranslations('public.company')
    const tl = await getTranslations('public.list')
    const tc = await getTranslations('public.cta')
    const format = await getFormatter()
    const company = list.facet
    // Where the company's offers are: the city most of the listed ones name.
    const seen = new Map<string, number>()
    for (const o of data.items) {
        const c = o.city || cityOf(o.location)
        if (c) seen.set(c, (seen.get(c) ?? 0) + 1)
    }
    const city = [...seen.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
    const citySlug = slug(city)
    const onMap = !!GOVERNORATES[citySlug]
    const cityFacet = data.cities.find((c) => c.slug === citySlug)
    const book = data.book
    const closes = book?.closes_on ? new Date(`${book.closes_on}T00:00:00`) : null
    const skills = (data.skills ?? []).slice(0, SKILLS)
    const others = data.companies.filter((c) => c.slug !== company.slug && (c.books ?? 0) > 0).slice(0, OTHERS)

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader active="companies" cities={data.cities} companies={data.companies} />
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-7 px-4 pb-20 pt-7 sm:px-8">
                <nav aria-label={t('crumbs')} className="text-sm font-semibold text-ink-3">
                    <Link href="/offres" className="hit text-ink-3 no-underline hover:text-ink">
                        {tl('offers')}
                    </Link>
                    <Sep />
                    <Link href="/offres/entreprises" className="hit text-ink-3 no-underline hover:text-ink">
                        {t('companies')}
                    </Link>
                    <Sep />
                    <span aria-current="page" className="text-ink">
                        {company.name}
                    </span>
                </nav>

                <section className="flex flex-col gap-5 rounded-[24px] border border-line-soft bg-white p-5 sm:flex-row sm:items-center sm:p-7">
                    <CompanyBadge company={company.name} size={80} className="text-xl" />
                    <div className="flex min-w-0 flex-col gap-2 sm:me-auto">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 font-display text-[30px] font-extrabold leading-none sm:text-[42px]">
                                {tl('companyTitle', { company: company.name })}
                            </h1>
                            {company.books ? <span className="rounded-md bg-lime px-2 py-1 text-[12.5px] font-bold">{t('bookTag')}</span> : null}
                        </div>
                        <span className="text-[15px] text-ink-2">{[city, t('topics', { count: company.count })].filter(Boolean).join(' · ')}</span>
                        {closes ? (
                            <span className="flex items-center gap-1.5 text-[14px] font-semibold text-warn-fg">
                                <Icon name="clock" size={15} />
                                {t('deadline', { date: format.dateTime(closes, { day: 'numeric', month: 'long', year: 'numeric' }) })}
                            </span>
                        ) : null}
                    </div>
                    <div className="flex flex-col gap-2.5 sm:min-w-[260px] sm:max-w-[300px]">
                        <p className="m-0 text-[14px] leading-snug text-ink-2">{tc('hookCompany', { count: company.count, company: company.name })}</p>
                        <GoogleCta source="company" />
                        <CtaNote className="text-[12.5px]" />
                        <Link href="/auth/signup" className="hit text-[14px] font-semibold text-ink-2 no-underline">
                            {tc('orEmail')}
                        </Link>
                    </div>
                </section>

                <div className="flex flex-col gap-7 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 flex-col gap-5">
                        {book ? (
                            <section className="flex flex-col gap-5 rounded-[20px] border border-[#DAD3FF] bg-[#F7F6FF] p-5 sm:flex-row sm:items-center sm:p-6">
                                <div
                                    aria-hidden
                                    className="relative h-[200px] w-[150px] flex-none self-center overflow-hidden rounded-xl border border-[#DAD3FF] bg-white"
                                >
                                    <div className="flex h-full flex-col gap-2 p-4 blur-[2px]">
                                        <span className="h-7 w-3/4 rounded bg-ink" />
                                        <span className="h-2 w-full rounded bg-line-strong" />
                                        <span className="h-2 w-5/6 rounded bg-line-strong" />
                                        <span className="mt-2 h-16 rounded bg-[#E7E3FF]" />
                                        <span className="h-2 w-4/5 rounded bg-line-strong" />
                                    </div>
                                    <span className="absolute inset-x-2 bottom-2 flex h-8 items-center justify-center rounded-lg bg-ink text-white">
                                        <Icon name="lock" size={14} />
                                    </span>
                                </div>
                                <div className="flex min-w-0 flex-col gap-2">
                                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-violet">
                                        {t('bookKicker', { company: company.name })}
                                    </span>
                                    <h2 className="m-0 font-display text-[22px] font-extrabold leading-tight sm:text-[26px]">
                                        {t('bookTitle', { count: book.topics, company: company.name })}
                                    </h2>
                                    <p className="m-0 text-[15px] leading-relaxed text-ink-2">{t('bookText')}</p>
                                    <div className="mt-1 flex flex-wrap items-center gap-3">
                                        <ButtonLink href="/auth/signup" className="bg-violet hover:bg-violet-hover">
                                            {t('read')}
                                        </ButtonLink>
                                        <Link href="/auth/signin" className="hit text-[14.5px] font-semibold text-ink no-underline">
                                            {t('signIn')}
                                        </Link>
                                    </div>
                                </div>
                            </section>
                        ) : null}
                        <h2 className="m-0 text-lg font-extrabold">
                            {t('listTitle')} <span className="font-medium text-ink-3">{format.number(company.count)}</span>
                        </h2>
                        <FilterBar list={list} filters={filters} total={data.total} />
                        <Results list={list} data={data} filters={filters} />
                    </div>

                    <aside className="flex w-full flex-none flex-col gap-4 lg:w-[340px]">
                        {onMap && cityFacet ? (
                            <section className="overflow-hidden rounded-[18px] border border-line-soft bg-white">
                                <div className="flex h-[190px] justify-center overflow-hidden bg-[#F7F8FA]">
                                    <TunisiaMap
                                        cities={data.cities.filter((c) => GOVERNORATES[c.slug])}
                                        focus={citySlug}
                                        label={t('mapLabel', { city })}
                                        className="w-[260px] flex-none"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 p-4">
                                    <b className="text-[15px]">{city}</b>
                                    <Link href={`/offres/ville/${citySlug}`} className="hit text-[14px] font-semibold no-underline">
                                        {t('cityOffers', { count: cityFacet.count, city })} <span className="inline-block rtl:-scale-x-100">→</span>
                                    </Link>
                                </div>
                            </section>
                        ) : null}
                        {skills.length ? (
                            <section className="flex flex-col gap-3 rounded-[18px] border border-line-soft bg-white p-5">
                                <h2 className="m-0 text-base font-extrabold">{t('skills')}</h2>
                                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                                    {skills.map((s) => (
                                        <li key={s.slug} className="grid grid-cols-[minmax(0,110px)_minmax(0,1fr)_28px] items-center gap-2.5 text-[14px]">
                                            <span className="truncate font-semibold">{s.name}</span>
                                            <span className="h-2 rounded-full bg-fill">
                                                <span
                                                    className="block h-full rounded-full bg-violet"
                                                    style={{ width: `${Math.min(100, (s.count / Math.max(data.total, skills[0].count, 1)) * 100)}%` }}
                                                />
                                            </span>
                                            <b className="text-end">{s.count}</b>
                                        </li>
                                    ))}
                                </ul>
                                <span className="text-[12.5px] text-ink-3">{t('skillsOf', { count: data.total })}</span>
                            </section>
                        ) : null}
                        <section className="flex flex-col gap-1 rounded-[18px] border border-line-soft bg-white p-5">
                            <h2 className="m-0 mb-1 text-base font-extrabold">{t('brief')}</h2>
                            <dl className="m-0 flex flex-col">
                                {[
                                    [t('type'), t('typePfe')],
                                    city ? [t('place'), city] : null,
                                    closes ? [t('deadlineShort'), format.dateTime(closes, { day: 'numeric', month: 'short', year: 'numeric' })] : null,
                                    [t('source'), company.books ? t('sourceBook') : t('sourceOther')],
                                ]
                                    .filter((x): x is string[] => x !== null)
                                    .map(([k, v]) => (
                                        <div key={k} className="flex justify-between gap-3 border-b border-line-soft py-2 text-[14px] last:border-0">
                                            <dt className="text-ink-3">{k}</dt>
                                            <dd className="m-0 text-end font-semibold">{v}</dd>
                                        </div>
                                    ))}
                            </dl>
                        </section>
                    </aside>
                </div>

                {others.length ? (
                    <section className="flex flex-col gap-3">
                        <h2 className="m-0 font-display text-[22px] font-extrabold sm:text-[24px]">{t('others')}</h2>
                        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
                            {others.map((c) => (
                                <li key={c.slug}>
                                    <Link
                                        href={`/offres/entreprise/${c.slug}`}
                                        className="flex items-center gap-3 rounded-[14px] border border-line-soft bg-white p-4 text-ink no-underline hover:border-ink"
                                    >
                                        <CompanyBadge company={c.name} size={44} />
                                        <span className="flex min-w-0 flex-col gap-0.5">
                                            <b className="truncate text-[15px]">{c.name}</b>
                                            <span className="text-[13px] text-ink-3">{t('topics', { count: c.count })}</span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : null}
            </main>
            <PublicFooter />
            <div aria-hidden className="h-28 lg:hidden" />
            <StickyCta hint={tc('barHintCompany', { count: company.count, company: company.name })} source="company_bar" />
        </div>
    )
}

const Sep = () => (
    <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
        ›
    </span>
)
