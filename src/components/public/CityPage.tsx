import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { PublicFacet, PublicFilters, PublicOffers } from '@/types/job'
import { FilterBar, Results } from './listParts'
import { CtaNote, GoogleCta, StickyCta } from './GoogleCta'
import type { ListKind } from './listPaths'
import { TunisiaMap } from './maps/OfferMaps'
import { GOVERNORATES } from './maps/points'
import OfferList from './OfferList'
import PublicHeader, { PublicFooter } from './PublicHeader'
import SearchForm from './SearchForm'
import { placeOf } from './listSeo'

const NEARBY = 4

// nearby are the governorates with open offers closest to slug on the map, nearest first.
export function nearby(slug: string, cities: PublicFacet[], n = NEARBY): PublicFacet[] {
    const at = GOVERNORATES[slug]
    if (!at) return []
    const d = (c: PublicFacet) => Math.hypot(GOVERNORATES[c.slug][0] - at[0], GOVERNORATES[c.slug][1] - at[1])
    return cities
        .filter((c) => c.slug !== slug && GOVERNORATES[c.slug])
        .sort((a, b) => d(a) - d(b))
        .slice(0, n)
}

// CityPage is /offres/ville/<slug>: the city with its place on the map and its rank, its offers with the search and
// filters, who hires there and the skills asked, then the cities nearby. Remote work and abroad have no map nor rank.
export default async function CityPage({ list, data, filters }: { list: ListKind; data: PublicOffers | null; filters: PublicFilters }) {
    const t = await getTranslations('public.city')
    const tl = await getTranslations('public.list')
    const tc = await getTranslations('public.cta')
    const format = await getFormatter()
    if (list.kind !== 'city' || !data) {
        return <OfferList list={list} data={data} filters={filters} />
    }
    const city = list.facet
    const govs = data.cities.filter((c) => GOVERNORATES[c.slug])
    const onMap = !!GOVERNORATES[city.slug]
    const rank = govs.findIndex((c) => c.slug === city.slug) + 1
    const inTunisia = govs.reduce((n, c) => n + c.count, 0)
    const share = inTunisia ? Math.round((city.count / inTunisia) * 100) : 0
    const companies = data.top_companies ?? []
    const skills = data.skills ?? []
    const close = nearby(city.slug, data.cities)

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader active="cities" cities={data.cities} companies={data.companies} />
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-8 px-4 pb-20 pt-7 sm:px-8">
                <section className="grid overflow-hidden rounded-[24px] border border-line-soft bg-white lg:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="flex flex-col gap-4 p-5 sm:p-8">
                        <nav aria-label={t('crumbs')} className="text-sm font-semibold text-ink-3">
                            <Link href="/offres" className="hit text-ink-3 no-underline hover:text-ink">
                                {tl('offers')}
                            </Link>
                            <Sep />
                            <Link href="/offres/villes" className="hit text-ink-3 no-underline hover:text-ink">
                                {t('cities')}
                            </Link>
                            <Sep />
                            <span aria-current="page" className="text-ink">
                                {city.name}
                            </span>
                        </nav>
                        <h1 className="m-0 font-display text-[34px] font-extrabold leading-none tracking-[-0.02em] sm:text-[52px]">
                            {tl('cityTitle', { city: city.name, place: placeOf(city.slug) })}
                        </h1>
                        <p className="m-0 max-w-[620px] text-[16px] leading-relaxed text-ink-2">
                            {tl('cityIntro', { count: city.count, city: city.name, place: placeOf(city.slug) })}
                        </p>
                        <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <Stat value={format.number(city.count)} label={t('statOffers')} accent />
                            {onMap && rank ? <Stat value={t('rank', { rank })} label={t('statRank')} /> : null}
                            {onMap && share ? <Stat value={`${share} %`} label={t('statShare')} /> : null}
                        </dl>
                        <p className="m-0 max-w-[620px] text-[15px] font-semibold leading-snug">
                            {tc('hookCity', { count: city.count, city: city.name, place: placeOf(city.slug) })}
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                            <GoogleCta source="city" className="sm:w-auto sm:min-w-[260px]" />
                            <ButtonLink href="/offres/villes" variant="secondary">
                                {t('change')}
                            </ButtonLink>
                        </div>
                        <CtaNote className="max-w-[620px]" />
                    </div>
                    {onMap ? (
                        <div className="hidden items-center justify-center border-s border-line-soft bg-[#F7F8FA] lg:flex">
                            <TunisiaMap cities={govs} focus={city.slug} label={t('mapLabel', { city: city.name })} className="max-w-[280px]" />
                        </div>
                    ) : null}
                </section>

                <section className="flex flex-col gap-4">
                    <SearchForm q={filters.q} city={city.slug} cities={data.cities} />
                    <FilterBar list={list} filters={filters} total={data.total} />
                </section>

                <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 flex-col gap-5">
                        <Results list={list} data={data} filters={filters} />
                    </div>
                    <aside className="flex w-full flex-none flex-col gap-4 lg:w-[360px]">
                        {companies.length ? (
                            <section className="flex flex-col gap-3 rounded-[18px] border border-line-soft bg-white p-5">
                                <h2 className="m-0 text-base font-extrabold">{t('hiring', { city: city.name })}</h2>
                                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                                    {companies.map((c) => (
                                        <li key={c.slug}>
                                            <Link
                                                href={`/offres/entreprise/${c.slug}`}
                                                className="grid grid-cols-[32px_minmax(0,1fr)_36px] items-center gap-2.5 text-[14px] text-ink no-underline hover:text-violet"
                                            >
                                                <CompanyBadge company={c.name} size={32} className="rounded-lg" />
                                                <span className="flex min-w-0 flex-col gap-1">
                                                    <span className="truncate font-semibold">{c.name}</span>
                                                    <span className="h-1.5 rounded-full bg-fill">
                                                        <span
                                                            className="block h-full rounded-full bg-violet"
                                                            style={{ width: `${(c.count / companies[0].count) * 100}%` }}
                                                        />
                                                    </span>
                                                </span>
                                                <b className="text-end">{format.number(c.count)}</b>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}
                        {skills.length ? (
                            <section className="flex flex-col gap-3 rounded-[18px] border border-line-soft bg-white p-5">
                                <h2 className="m-0 text-base font-extrabold">{t('skills')}</h2>
                                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                                    {skills.map((s) => (
                                        <li key={s.slug} className="rounded-lg bg-violet-soft px-2.5 py-1 text-[13px] font-semibold text-violet-hover">
                                            {s.name} <span className="font-medium opacity-70">{s.count}</span>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}
                        <section className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-5 text-white">
                            <b className="font-display text-[20px]">{t('scoreTitle')}</b>
                            <span className="text-[14px] leading-relaxed text-white/75">{t('scoreText', { count: city.count, city: city.name })}</span>
                            <GoogleCta source="city_score" className="mt-1 bg-lime text-ink hover:bg-lime hover:text-ink" />
                            <Link href="/auth/signup" className="hit text-[13.5px] font-semibold text-white/80 no-underline hover:text-white">
                                {tc('orEmail')}
                            </Link>
                        </section>
                    </aside>
                </div>

                {close.length ? (
                    <section className="flex flex-col gap-3">
                        <h2 className="m-0 font-display text-[22px] font-extrabold sm:text-[24px]">{t('nearby')}</h2>
                        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
                            {close.map((c) => (
                                <li key={c.slug}>
                                    <Link
                                        href={`/offres/ville/${c.slug}`}
                                        className="flex items-center justify-between rounded-[14px] border border-line-soft bg-white px-4 py-4 text-ink no-underline hover:border-ink"
                                    >
                                        <b className="text-[16px]">{c.name}</b>
                                        <span className="text-[14px] text-ink-3">{t('offers', { count: c.count })}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : null}

                {onMap ? (
                    <section className="flex max-w-[820px] flex-col gap-2">
                        <h2 className="m-0 text-lg font-extrabold">{t('aboutTitle', { city: city.name })}</h2>
                        <p className="m-0 text-[15px] leading-relaxed text-ink-2">
                            {t('aboutText', {
                                city: city.name,
                                count: city.count,
                                rank,
                                companies: companies
                                    .slice(0, 3)
                                    .map((c) => c.name)
                                    .join(', '),
                            })}
                        </p>
                    </section>
                ) : null}
            </main>
            <PublicFooter />
            <div aria-hidden className="h-28 lg:hidden" />
            <StickyCta hint={tc('barHintCity', { count: city.count, city: city.name, place: placeOf(city.slug) })} source="city_bar" />
        </div>
    )
}

const Sep = () => (
    <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
        ›
    </span>
)

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
    return (
        <div className={cn('flex flex-col-reverse justify-end gap-1 rounded-2xl border p-4', accent ? 'border-ink bg-lime' : 'border-line-soft bg-white')}>
            <dt className={cn('text-[13px]', accent ? 'text-ink' : 'text-ink-3')}>{label}</dt>
            <dd className="m-0 font-display text-[28px] font-extrabold leading-none">{value}</dd>
        </div>
    )
}
