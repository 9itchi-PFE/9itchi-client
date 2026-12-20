import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { CtaNote, GoogleCta, StickyCta } from './GoogleCta'
import { cn } from '@/lib/cn'
import type { PublicFacet, PublicFilters, PublicOffers } from '@/types/job'
import { type ListKind, filtered } from './listPaths'
import PublicHeader, { PublicFooter } from './PublicHeader'
import { FilterBar, Results } from './listParts'
import SearchForm from './SearchForm'
import { placeOf } from './listSeo'

// OfferList is a public list of open offers (all, one city, one company), drawn on the server so search engines
// read every offer: the search and filters on top, the offers, the pager, and on the end side the way to sign up and
// the cities and companies with the most offers.
export default async function OfferList({ list, data, filters = {} }: { list: ListKind; data: PublicOffers | null; filters?: PublicFilters }) {
    const t = await getTranslations('public.list')
    const tc = await getTranslations('public.cta')
    const hint =
        list.kind === 'city' && data
            ? tc('barHintCity', { count: data.total, city: list.facet.name, place: placeOf(list.facet.slug) })
            : list.kind === 'company' && data
              ? tc('barHintCompany', { count: data.total, company: list.facet.name })
              : tc('barHint')
    const title =
        list.kind === 'all'
            ? t('allTitle')
            : list.kind === 'city'
              ? t('cityTitle', { city: list.facet.name, place: placeOf(list.facet.slug) })
              : t('companyTitle', { company: list.facet.name })
    const narrowed = filtered(filters)
    const intro = !data
        ? null
        : narrowed
          ? t('results', { count: data.total })
          : list.kind === 'all'
            ? t('allIntro', { count: data.total })
            : list.kind === 'city'
              ? t('cityIntro', { count: data.total, city: list.facet.name, place: placeOf(list.facet.slug) })
              : t('companyIntro', { count: data.total, company: list.facet.name })

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader
                active={list.kind === 'city' ? 'cities' : list.kind === 'company' ? 'companies' : 'offers'}
                cities={data?.cities}
                companies={data?.companies}
            />
            <section className="border-b border-line-soft bg-white">
                <div className="mx-auto box-border flex w-full max-w-[1320px] flex-col gap-5 px-4 pb-6 pt-7 sm:px-8">
                    <nav aria-label={t('offers')} className="text-sm font-semibold leading-relaxed text-ink-3">
                        <Link href="/" className="hit text-ink-3 no-underline hover:text-ink">
                            {t('home')}
                        </Link>
                        <Sep />
                        {list.kind === 'all' ? (
                            <span aria-current="page" className="text-ink">
                                {t('offers')}
                            </span>
                        ) : (
                            <>
                                <Link href="/offres" className="hit text-ink-3 no-underline hover:text-ink">
                                    {t('offers')}
                                </Link>
                                <Sep />
                                <span aria-current="page" className="text-ink">
                                    {list.facet.name}
                                </span>
                            </>
                        )}
                    </nav>
                    <header className="flex flex-col gap-2">
                        <h1 className="m-0 font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-[42px]">{title}</h1>
                        {intro ? <p className="m-0 text-base text-ink-2">{intro}</p> : null}
                    </header>
                    {data ? <SearchForm q={filters.q} city={list.kind === 'city' ? list.facet.slug : ''} cities={data.cities} /> : null}
                    <FilterBar list={list} filters={filters} total={data?.total} />
                </div>
            </section>
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-8 px-4 pb-20 pt-7 sm:px-8 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-5">
                    <Results list={list} data={data} filters={filters} />
                </div>
                <aside className="flex w-full flex-none flex-col gap-4 lg:sticky lg:top-[88px] lg:w-[360px]">
                    <section className="flex flex-col gap-4 rounded-[20px] border-[1.5px] border-ink bg-white p-6 shadow-card">
                        <span className="self-start rounded-full bg-lime px-2.5 py-1 text-[13px] font-semibold">{t('ctaTag')}</span>
                        <h2 className="m-0 text-[22px] font-extrabold leading-tight">{t('ctaTitle')}</h2>
                        <p className="m-0 text-[15px] leading-relaxed text-ink-2">{t('ctaText')}</p>
                        <GoogleCta source="offers" />
                        <CtaNote />
                        <Link href="/auth/signup" data-track-label="offers_signup_email" className="hit text-center text-sm font-semibold text-ink-2 no-underline">
                            {tc('orEmail')}
                        </Link>
                        <Link href="/auth/signin" className="hit text-center text-sm font-semibold no-underline">
                            {t('signIn')}
                        </Link>
                    </section>
                    {data ? (
                        <>
                            <FacetLinks
                                title={t('topCities')}
                                kind="ville"
                                items={data.cities.slice(0, 8)}
                                current={list.kind === 'city' ? list.facet.slug : ''}
                                all={{ href: '/offres/villes', label: t('allCities') }}
                            />
                            <FacetLinks
                                title={t('topCompanies')}
                                kind="entreprise"
                                items={data.companies.slice(0, 12)}
                                current={list.kind === 'company' ? list.facet.slug : ''}
                                all={{ href: '/offres/entreprises', label: t('allCompanies') }}
                            />
                        </>
                    ) : null}
                </aside>
            </main>
            <PublicFooter />
            <div aria-hidden className="h-28 lg:hidden" />
            <StickyCta hint={hint} source="offers_bar" />
        </div>
    )
}

const Sep = () => (
    <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
        ›
    </span>
)

// FacetLinks are the cities or companies with the most open offers, each a link to its own page, then the page
// listing them all.
function FacetLinks(props: { title: string; kind: 'ville' | 'entreprise'; items: PublicFacet[]; current: string; all: { href: string; label: string } }) {
    if (props.items.length === 0) return null
    return (
        <nav aria-label={props.title} className="flex flex-col gap-2 rounded-[20px] border border-line-soft bg-white p-6">
            <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-ink-3">{props.title}</h2>
            <ul className="m-0 flex list-none flex-col p-0">
                {props.items.map((f) => (
                    <li key={f.slug}>
                        <Link
                            href={`/offres/${props.kind}/${f.slug}`}
                            aria-current={f.slug === props.current ? 'page' : undefined}
                            className={cn(
                                'flex items-center justify-between gap-3 border-b border-line-soft py-2.5 text-[14.5px] text-ink no-underline hover:text-violet',
                                f.slug === props.current && 'font-semibold text-violet',
                            )}
                        >
                            <span className="min-w-0 truncate">{f.name}</span>
                            <span className="text-[13px] text-ink-3">{f.count}</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <Link href={props.all.href} className="hit mt-1 text-[14px] font-semibold no-underline">
                {props.all.label} <span className="inline-block rtl:-scale-x-100">→</span>
            </Link>
        </nav>
    )
}
