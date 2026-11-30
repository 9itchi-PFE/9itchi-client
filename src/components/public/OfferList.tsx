import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { CompanyBadge, DeadlineText, Facts } from '@/components/jobs/OfferCard'
import { fresh } from '@/components/jobs/offer'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { cityOf } from '@/lib/slug'
import type { PublicFacet, PublicFilters, PublicOfferItem, PublicOffers } from '@/types/job'
import { type ListKind, filtered, pagePath, pages, toggle } from './listPaths'
import PublicHeader, { PublicFooter } from './PublicHeader'
import SearchForm from './SearchForm'

const chip = 'hit inline-flex h-9 items-center rounded-full border px-3.5 text-[13.5px] font-semibold no-underline'
const chipOff = 'border-line bg-white text-ink-2 hover:border-ink hover:text-ink'
const chipOn = 'border-ink bg-ink text-white hover:text-white'
const SKILLS_SHOWN = 3

// OfferList is a public list of open offers (all, one city, one company), drawn on the server so search engines
// read every offer: the search and filters on top, the offers, the pager, and on the end side the way to sign up and
// the cities and companies with the most offers.
export default async function OfferList({ list, data, filters = {} }: { list: ListKind; data: PublicOffers | null; filters?: PublicFilters }) {
    const t = await getTranslations('public.list')
    const title =
        list.kind === 'all' ? t('allTitle') : list.kind === 'city' ? t('cityTitle', { city: list.facet.name }) : t('companyTitle', { company: list.facet.name })
    const last = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1
    const narrowed = filtered(filters)
    const intro = !data
        ? null
        : narrowed
          ? t('results', { count: data.total })
          : list.kind === 'all'
            ? t('allIntro', { count: data.total })
            : list.kind === 'city'
              ? t('cityIntro', { count: data.total, city: list.facet.name })
              : t('companyIntro', { count: data.total, company: list.facet.name })
    const filterLinks: { label: string; on: boolean; next: PublicFilters }[] = [
        { label: t('paid'), on: !!filters.paid, next: toggle(filters, 'paid') },
        { label: t('remoteFilter'), on: !!filters.remote, next: toggle(filters, 'remote') },
        { label: t('months46'), on: filters.months === '4-6', next: toggle(filters, 'months', '4-6') },
        { label: t('fromBook'), on: !!filters.book, next: toggle(filters, 'book') },
    ]
    const clear: PublicFilters = filters.q ? { q: filters.q } : {}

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
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="me-1 text-[13.5px] font-semibold text-ink-3">{t('filterLabel')}</span>
                        <Link href={pagePath(list, 1, clear)} className={cn(chip, Object.keys(filters).some((k) => k !== 'q') ? chipOff : chipOn)}>
                            {data ? t('allCount', { count: data.total }) : t('all')}
                        </Link>
                        {filterLinks.map((f) => (
                            <Link
                                key={f.label}
                                href={pagePath(list, 1, f.next)}
                                aria-pressed={f.on}
                                rel="nofollow"
                                className={cn(chip, f.on ? chipOn : chipOff)}
                            >
                                {f.label}
                            </Link>
                        ))}
                        <span className="ms-auto flex items-center gap-1 text-[13.5px] text-ink-3">
                            {t('sortLabel')}
                            <Link
                                href={pagePath(list, 1, { ...filters, sort: undefined })}
                                rel="nofollow"
                                aria-current={filters.sort !== 'closing' ? 'true' : undefined}
                                className={cn('hit px-1.5 font-semibold no-underline', filters.sort !== 'closing' ? 'text-ink' : 'text-ink-3 hover:text-ink')}
                            >
                                {t('sortRecent')}
                            </Link>
                            <span aria-hidden>·</span>
                            <Link
                                href={pagePath(list, 1, { ...filters, sort: 'closing' })}
                                rel="nofollow"
                                aria-current={filters.sort === 'closing' ? 'true' : undefined}
                                className={cn('hit px-1.5 font-semibold no-underline', filters.sort === 'closing' ? 'text-ink' : 'text-ink-3 hover:text-ink')}
                            >
                                {t('sortClosing')}
                            </Link>
                        </span>
                    </div>
                </div>
            </section>
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-8 px-4 pb-20 pt-7 sm:px-8 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-5">
                    {!data ? (
                        <section className="flex flex-col gap-2 rounded-[20px] border border-line-soft bg-white p-6">
                            <h2 className="m-0 text-lg font-extrabold">{t('errorTitle')}</h2>
                            <p className="m-0 text-[15px] text-ink-2">{t('errorText')}</p>
                        </section>
                    ) : data.items.length === 0 ? (
                        <section className="flex flex-col items-start gap-3 rounded-[20px] border border-line-soft bg-white p-6">
                            <h2 className="m-0 text-lg font-extrabold">{narrowed ? t('noMatchTitle') : t('emptyTitle')}</h2>
                            <p className="m-0 text-[15px] text-ink-2">{narrowed ? t('noMatchText') : t('emptyText')}</p>
                            {narrowed ? (
                                <ButtonLink href={pagePath(list, 1)} variant="secondary">
                                    {t('clear')}
                                </ButtonLink>
                            ) : (
                                <ButtonLink href="/auth/signup">{t('signUp')}</ButtonLink>
                            )}
                        </section>
                    ) : (
                        <ol className="m-0 flex list-none flex-col gap-3 p-0">
                            {data.items.map((o) => (
                                <li key={o.id}>
                                    <OfferRow offer={o} t={{ remote: t('remote'), isNew: t('isNew'), easyApply: t('easyApply'), book: t('bookTag') }} />
                                </li>
                            ))}
                        </ol>
                    )}
                    {data && last > 1 ? (
                        <nav aria-label={t('pageOf', { page: data.page, pages: last })} className="flex flex-wrap items-center justify-center gap-1.5">
                            {data.page > 1 ? (
                                <ButtonLink href={pagePath(list, data.page - 1, filters)} variant="secondary" size="sm" rel="prev">
                                    {t('prev')}
                                </ButtonLink>
                            ) : null}
                            {pages(data.page, last).map((n, i) =>
                                n === null ? (
                                    <span key={`gap${i}`} aria-hidden className="px-1 text-ink-3">
                                        …
                                    </span>
                                ) : n === data.page ? (
                                    <span
                                        key={n}
                                        aria-current="page"
                                        className="flex h-9 min-w-9 items-center justify-center rounded-[10px] bg-ink px-2 text-[13.5px] font-semibold text-white"
                                    >
                                        {n}
                                    </span>
                                ) : (
                                    <Link
                                        key={n}
                                        href={pagePath(list, n, filters)}
                                        aria-label={t('pageOf', { page: n, pages: last })}
                                        className="hit flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-line bg-white px-2 text-[13.5px] font-semibold text-ink no-underline hover:border-ink"
                                    >
                                        {n}
                                    </Link>
                                ),
                            )}
                            {data.page < last ? (
                                <ButtonLink href={pagePath(list, data.page + 1, filters)} variant="secondary" size="sm" rel="next">
                                    {t('next')}
                                </ButtonLink>
                            ) : null}
                        </nav>
                    ) : null}
                </div>
                <aside className="flex w-full flex-none flex-col gap-4 lg:sticky lg:top-[88px] lg:w-[360px]">
                    <section className="flex flex-col gap-4 rounded-[20px] border-[1.5px] border-ink bg-white p-6 shadow-card">
                        <span className="self-start rounded-full bg-lime px-2.5 py-1 text-[13px] font-semibold">{t('ctaTag')}</span>
                        <h2 className="m-0 text-[22px] font-extrabold leading-tight">{t('ctaTitle')}</h2>
                        <p className="m-0 text-[15px] leading-relaxed text-ink-2">{t('ctaText')}</p>
                        <ButtonLink href="/auth/signup" size="lg">
                            {t('signUp')}
                        </ButtonLink>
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
        </div>
    )
}

const Sep = () => (
    <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
        ›
    </span>
)

// OfferRow is one offer of a public list: company and place with its tags, the title (a link to the shared offer
// page), the start of its text, its facts and skills, and its deadline.
export function OfferRow({ offer: o, t }: { offer: PublicOfferItem; t: { remote: string; isNew: string; easyApply: string; book: string } }) {
    const place = o.work_mode === 'remote' ? t.remote : o.city || cityOf(o.location) || o.location
    const skills = o.skills ?? []
    return (
        <article className="relative flex gap-4 rounded-2xl border-[1.5px] border-line-soft bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)] transition-colors hover:border-ink">
            <CompanyBadge company={o.company} size={48} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex flex-wrap items-center gap-2 text-[13.5px] text-ink-3">
                    <span className="font-semibold text-ink">{o.company}</span>
                    {place ? (
                        <>
                            <span aria-hidden>·</span>
                            <span>{place}</span>
                        </>
                    ) : null}
                    {o.from_book ? <span className="rounded-md bg-lime px-1.5 py-px text-xs font-bold text-ink">{t.book}</span> : null}
                    {fresh(o.posted_at) ? (
                        <span className="rounded-full bg-violet-soft px-[7px] py-px text-xs font-semibold text-violet-hover">{t.isNew}</span>
                    ) : null}
                </span>
                <h2 className="m-0 text-[17px] font-semibold leading-[1.35] tracking-[-0.005em]">
                    <Link
                        href={`/offres/${o.id}`}
                        className="text-ink no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline"
                    >
                        {o.title}
                    </Link>
                </h2>
                {o.snippet ? <p className="m-0 line-clamp-2 text-[14.5px] leading-relaxed text-ink-2">{o.snippet}</p> : null}
                <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Facts job={o} />
                    {skills.length ? (
                        <span className="flex flex-wrap gap-1.5">
                            {skills.slice(0, SKILLS_SHOWN).map((s) => (
                                <span key={s} className="rounded-lg bg-violet-soft px-2 py-0.5 text-[12.5px] font-semibold text-violet-hover">
                                    {s}
                                </span>
                            ))}
                            {skills.length > SKILLS_SHOWN ? (
                                <span className="px-1 py-0.5 text-[12.5px] font-semibold text-ink-3">+{skills.length - SKILLS_SHOWN}</span>
                            ) : null}
                        </span>
                    ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2.5 text-[13px]">
                    {o.easy_apply ? <span className="text-ink-3">{t.easyApply}</span> : null}
                    <DeadlineText closesOn={o.closes_on} className="ms-auto" />
                </span>
            </div>
        </article>
    )
}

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
