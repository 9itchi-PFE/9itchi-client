import Link from 'next/link'
import { getFormatter, getTranslations } from 'next-intl/server'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import type { PublicFacet, PublicOffers } from '@/types/job'
import CityFinder from './CityFinder'
import { TunisiaMap, WorldMap } from './maps/OfferMaps'
import { GOVERNORATES } from './maps/points'
import PublicHeader, { PublicFooter } from './PublicHeader'

export const REMOTE = 'teletravail'
export const ABROAD = 'a-l-etranger'
const TOP = 4

// CitiesPage is /offres/villes: where the open offers are, on a map of Tunisia (bubbles per governorate) beside the
// list of governorates, the four with the most offers, then a map of the world and the countries, remote work and
// abroad. Drawn on the server so search engines follow every city link.
export default async function CitiesPage({ data }: { data: PublicOffers | null }) {
    const t = await getTranslations('public.cities')
    const tl = await getTranslations('public.list')
    const format = await getFormatter()
    const cities = data?.cities ?? []
    const govs = cities.filter((c) => GOVERNORATES[c.slug])
    const inTunisia = govs.reduce((n, c) => n + c.count, 0)
    const remote = cities.find((c) => c.slug === REMOTE)
    const abroad = cities.find((c) => c.slug === ABROAD)
    const countries = data?.countries ?? []
    const share = (n: number) => (inTunisia ? Math.round((n / inTunisia) * 100) : 0)

    return (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader active="cities" cities={cities} companies={data?.companies} />
            <main className="mx-auto box-border flex w-full max-w-[1320px] flex-1 flex-col gap-12 px-4 pb-20 pt-8 sm:px-8">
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
                        <dl className="m-0 grid grid-cols-2 gap-3">
                            <Stat value={format.number(inTunisia)} label={t('statTunisia')} accent />
                            <Stat value={format.number(govs.length)} label={t('statGovs')} />
                            <Stat value={format.number(remote?.count ?? 0)} label={t('statRemote')} />
                            <Stat value={format.number(countries.filter((c) => c.slug !== 'tunisie').length)} label={t('statCountries')} />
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
                        <section className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1">
                                <h2 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('mapTitle')}</h2>
                                <p className="m-0 text-[14.5px] text-ink-3">
                                    {govs[0] ? t('mapText', { city: govs[0].name, share: share(govs[0].count) }) : null}
                                </p>
                            </div>
                            <div className="grid gap-5 rounded-[20px] border border-line-soft bg-white p-4 sm:p-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
                                <div className="relative mx-auto w-full max-w-[440px]">
                                    <TunisiaMap cities={govs} label={t('mapLabel')} className="rounded-2xl" />
                                    <div
                                        aria-hidden
                                        className="absolute bottom-3 start-3 flex items-center gap-3 rounded-lg border border-line-soft bg-white/95 px-3 py-2 text-xs text-ink-3"
                                    >
                                        {[10, 150, 1000].map((n) => (
                                            <span key={n} className="flex items-center gap-1.5">
                                                <span
                                                    className="rounded-full bg-violet"
                                                    style={{ width: Math.max(8, Math.sqrt(n) * 1.55 * 0.6), height: Math.max(8, Math.sqrt(n) * 1.55 * 0.6) }}
                                                />
                                                {format.number(n)}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <CityFinder
                                    items={govs}
                                    max={govs[0]?.count ?? 1}
                                    labels={{ search: t('search'), head: t('headGov'), offers: t('headOffers'), none: t('noCity') }}
                                />
                            </div>
                        </section>

                        <section className="flex flex-col gap-4">
                            <h2 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('topTitle')}</h2>
                            <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-4">
                                {govs.slice(0, TOP).map((c, i) => (
                                    <li key={c.slug}>
                                        <Link
                                            href={`/offres/ville/${c.slug}`}
                                            className={cn(
                                                'flex h-full flex-col gap-3 rounded-[18px] border p-5 no-underline',
                                                i === 0
                                                    ? 'border-ink bg-ink text-white hover:text-white'
                                                    : 'border-line-soft bg-white text-ink hover:border-ink',
                                            )}
                                        >
                                            <span className={cn('font-mono text-xs', i === 0 ? 'text-lime' : 'text-ink-3')}>N°{i + 1}</span>
                                            <b className="font-display text-[28px] leading-none">{c.name}</b>
                                            <span className="text-[14px] opacity-80">{t('cardCount', { count: c.count, share: share(c.count) })}</span>
                                            <span className={cn('mt-1 text-[13.5px] font-semibold', i === 0 ? 'text-lime' : 'text-violet')}>
                                                {t('seeOffers')} <span className="inline-block rtl:-scale-x-100">→</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {countries.length ? (
                            <section className="flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <h2 className="m-0 font-display text-[24px] font-extrabold sm:text-[28px]">{t('worldTitle')}</h2>
                                    <p className="m-0 text-[14.5px] text-ink-3">{t('worldText')}</p>
                                </div>
                                <div className="flex flex-col gap-4 rounded-[20px] border border-line-soft bg-white p-4 sm:p-5">
                                    <WorldMap countries={countries} label={t('worldLabel')} />
                                    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                                        {countries.map((c) => (
                                            <li key={c.slug}>
                                                <Link
                                                    href={c.slug === 'tunisie' ? '/offres' : abroad ? `/offres/ville/${ABROAD}` : '/offres'}
                                                    className={cn(
                                                        'hit inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[14px] font-semibold text-ink no-underline',
                                                        c.slug === 'tunisie' ? 'border-ink bg-lime' : 'border-line bg-white hover:border-ink',
                                                    )}
                                                >
                                                    {c.name}
                                                    <span className="font-medium text-ink-3">{format.number(c.count)}</span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </section>
                        ) : null}

                        <section className="grid gap-3.5 md:grid-cols-2">
                            {[
                                remote ? { f: remote, icon: 'place' as const, text: t('remoteText', { count: remote.count }) } : null,
                                abroad ? { f: abroad, icon: 'pin' as const, text: t('abroadText', { count: abroad.count }) } : null,
                            ]
                                .filter((x): x is { f: PublicFacet; icon: 'place' | 'pin'; text: string } => x !== null)
                                .map(({ f, icon, text }) => (
                                    <Link
                                        key={f.slug}
                                        href={`/offres/ville/${f.slug}`}
                                        className="flex items-center gap-4 rounded-[18px] border border-[#DAD3FF] bg-[#F7F6FF] p-5 text-ink no-underline hover:border-violet"
                                    >
                                        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-white text-violet">
                                            <Icon name={icon} size={22} />
                                        </span>
                                        <span className="flex min-w-0 flex-col gap-0.5">
                                            <b className="text-[17px]">{f.name}</b>
                                            <span className="text-[14.5px] text-ink-3">{text}</span>
                                        </span>
                                        <span aria-hidden className="ms-auto font-semibold text-violet rtl:-scale-x-100">
                                            →
                                        </span>
                                    </Link>
                                ))}
                        </section>

                        <section className="flex flex-col items-start gap-3 rounded-[20px] border-[1.5px] border-ink bg-white p-6 shadow-card sm:flex-row sm:items-center">
                            <span className="flex flex-col gap-1 sm:me-auto">
                                <b className="text-[19px]">{t('alertTitle')}</b>
                                <span className="text-[15px] text-ink-2">{t('alertText')}</span>
                            </span>
                            <ButtonLink href="/auth/signup">{tl('signUp')}</ButtonLink>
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
            <dd className="m-0 font-display text-[28px] font-extrabold leading-none sm:text-[32px]">{value}</dd>
        </div>
    )
}
