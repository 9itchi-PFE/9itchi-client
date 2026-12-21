'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useFormatter, useTranslations } from 'next-intl'
import { Sk } from '@/components/jobs/OfferStates'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { fresh, sourceName } from '@/components/jobs/offer'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { useToast } from '@/components/ui/Toast'
import { getServiceBaseUrl } from '@/configs/services.config'
import { usePublicCompanyOffers, usePublicJob } from '@/hooks/useJobs'
import { usePlans } from '@/hooks/usePlans'
import { cityOf, slug } from '@/lib/slug'
import { errorStatus } from '@/services/ApiService'
import type { PublicJob } from '@/types/job'
import { freeApplications } from './HomeScreen'
import { CtaNote, GoogleCta, StickyCta } from './GoogleCta'
import PublicHeader, { PublicFooter } from './PublicHeader'

const main = 'mx-auto box-border flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 pb-20 pt-7 sm:px-8 lg:flex-row lg:items-start'
const OTHERS = 3

// PublicOffer is an offer shared by link, for someone with no account: what is known of it (what the offer does not
// say is named once, never shown as « Non précisé »), the subject and skills, where it comes from (the PFE book page,
// blurred), the other topics of its company. Applying needs an account, so the side card leads to sign-up (or
// sign-in, back to the same offer inside 9itchi).
export default function PublicOffer({ id }: { id: string }) {
    const t = useTranslations('public.offer')
    const tl = useTranslations('public.list')
    const tm = useTranslations('prefs.modes')
    const tc = useTranslations('public.cta')
    const format = useFormatter()
    const toast = useToast()
    const offer = usePublicJob(id)
    const count = freeApplications(usePlans().data?.items)
    const [copied, setCopied] = useState(false)
    const inside = `/jobs/${id}`
    const barred = !!offer.data && !offer.data.closed

    const shell = (body: React.ReactNode) => (
        <div className="flex min-h-screen min-h-dvh flex-col bg-page">
            <PublicHeader signInTo={inside} active="offers" />
            {body}
            <PublicFooter />
            {barred ? <div aria-hidden className="h-28 lg:hidden" /> : null}
        </div>
    )

    if (offer.isLoading) {
        return shell(
            <main aria-busy="true" aria-label={t('loading')} className={main}>
                <div className="flex flex-1 flex-col gap-4">
                    <Sk className="h-12 w-72 rounded-lg" />
                    <Sk className="h-[260px] w-full rounded-[20px]" />
                </div>
                <Sk className="h-[320px] w-full rounded-[20px] lg:w-[380px]" />
            </main>,
        )
    }
    if (offer.isError || !offer.data) {
        const gone = errorStatus(offer.error) === 404 || errorStatus(offer.error) === 400
        return shell(
            <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-start gap-4 px-4 py-16 sm:px-8">
                <h1 className="m-0 font-display text-[30px] font-extrabold leading-tight">{gone ? t('notFoundTitle') : t('error')}</h1>
                {gone ? <p className="m-0 text-base text-ink-2">{t('notFoundText')}</p> : null}
                {gone ? <ButtonLink href="/">{t('notFoundCta')}</ButtonLink> : <Button onClick={() => offer.refetch()}>{t('retry')}</Button>}
            </main>,
        )
    }

    const o = offer.data
    const day = (d: string | null) => (d ? new Date(`${d}T00:00:00`) : null)
    const start = day(o.starts_on)
    const closes = day(o.closes_on)
    const city = o.city ?? cityOf(o.location)
    const place = o.work_mode === 'remote' ? tm('remote') : o.location || city

    // What is known goes in the facts; what is not is named once below them.
    const facts: [string, string][] = []
    const missing: string[] = []
    if (place) facts.push([t('place'), place])
    if (o.stipend_tnd != null) facts.push([t('pay'), o.stipend_tnd > 0 ? t('perMonth', { amount: format.number(o.stipend_tnd) }) : t('unpaid')])
    else missing.push(t('missingPay'))
    if (o.duration_months) facts.push([t('length'), t('months', { count: o.duration_months })])
    else missing.push(t('missingLength'))
    if (start) facts.push([t('start'), format.dateTime(start, { month: 'long', year: 'numeric' })])
    else missing.push(t('missingStart'))
    if (o.work_mode && o.work_mode !== 'remote') facts.push([t('mode'), tm(o.work_mode)])
    else if (!o.work_mode) missing.push(t('missingMode'))
    facts.push([t('type'), t('typePfe')])
    if (!o.closed) facts.push([t('apply'), t('applyEasy')])

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href)
            setCopied(true)
            toast(t('copied'))
        } catch {
            toast(window.location.href)
        }
    }

    return shell(
        <main className={main}>
            <article className="flex min-w-0 flex-1 flex-col gap-6">
                <nav aria-label={t('crumbs')} className="text-sm font-semibold leading-relaxed text-ink-3">
                    <Link href="/offres" className="hit text-ink-3 no-underline hover:text-ink">
                        {tl('offers')}
                    </Link>
                    {slug(city) ? (
                        <>
                            <Sep />
                            <Link href={`/offres/ville/${slug(city)}`} className="hit text-ink-3 no-underline hover:text-ink">
                                {city}
                            </Link>
                        </>
                    ) : null}
                    <Sep />
                    <span className="text-ink">{o.company}</span>
                </nav>
                <header className="flex items-start gap-4">
                    <CompanyBadge company={o.company} size={56} className="text-[15px]" />
                    <div className="flex min-w-0 flex-col gap-2">
                        <span className="flex flex-wrap items-center gap-2 text-[14.5px] text-ink-2">
                            <strong className="text-ink">{o.company}</strong>
                            {city ? <span>· {city}</span> : null}
                            {o.book_title ? (
                                <span className="rounded-md bg-lime px-2 py-0.5 text-[12.5px] font-bold text-ink">
                                    {o.pdf_page ? t('bookPage', { title: o.book_title, page: o.pdf_page }) : t('fromBook', { title: o.book_title })}
                                </span>
                            ) : null}
                            {o.posted_at && fresh(o.posted_at) && !o.closed ? (
                                <span className="rounded-full bg-violet-soft px-2 py-0.5 text-[12.5px] font-semibold text-violet-hover">{tl('isNew')}</span>
                            ) : null}
                            {o.closed ? (
                                <span className="rounded-full bg-warn-bg px-2.5 py-0.5 text-[12.5px] font-semibold text-warn-fg">{t('closed')}</span>
                            ) : closes ? (
                                <span className="rounded-full bg-fill px-2.5 py-0.5 text-[12.5px] font-semibold text-ink-2">
                                    {t('closes', { date: format.dateTime(closes, { day: 'numeric', month: 'long' }) })}
                                </span>
                            ) : null}
                        </span>
                        <h1 className="m-0 font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-[40px]">{o.title}</h1>
                        {o.posted_at ? (
                            <span className="text-[14px] text-ink-3">
                                {t('added', { date: format.dateTime(new Date(o.posted_at), { day: 'numeric', month: 'long', year: 'numeric' }) })}
                            </span>
                        ) : null}
                    </div>
                </header>

                <section aria-label={t('essentials')} className="flex flex-col gap-3">
                    <dl className="m-0 flex flex-wrap gap-px overflow-hidden rounded-2xl border border-line-soft bg-line-soft">
                        {facts.map(([k, v]) => (
                            <div key={k} className="flex min-w-0 flex-[1_1_150px] flex-col gap-1 bg-white px-4 py-3.5">
                                <dt className="text-[12.5px] font-semibold text-ink-3">{k}</dt>
                                <dd className="m-0 text-[15px] font-semibold">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    {missing.length ? (
                        <p className="m-0 flex items-start gap-2.5 rounded-xl bg-fill px-4 py-3 text-[14px] leading-relaxed text-ink-2">
                            <Icon name="eye" size={16} className="mt-0.5 flex-none text-ink-3" />
                            <span>
                                {t(o.book_title ? 'missingBook' : 'missingOffer', { list: format.list(missing, { type: 'conjunction' }) })}
                                {o.closed ? null : ` ${t('missingAsk')}`}
                            </span>
                        </p>
                    ) : null}
                </section>

                <section className="flex flex-col gap-3 rounded-[20px] border border-line-soft bg-white p-6">
                    <h2 className="m-0 text-lg font-extrabold">{t('subject')}</h2>
                    <p className="m-0 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{o.description}</p>
                    <h2 className="m-0 mt-3 text-lg font-extrabold">{t('skills')}</h2>
                    {o.skills?.length ? (
                        <div className="flex flex-wrap gap-2">
                            {o.skills.map((s) => (
                                <span key={s} dir="ltr" className="rounded-lg bg-violet-soft px-2.5 py-1 text-[13px] font-semibold text-violet-hover">
                                    {s}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="m-0 text-[15px] text-ink-3">{t('noSkills')}</p>
                    )}
                </section>

                <Source offer={o} id={id} />

                {o.closed ? null : <OtherTopics offer={o} city={city} />}
            </article>
            <aside className="flex w-full flex-none flex-col gap-3 lg:sticky lg:top-[88px] lg:w-[360px]">
                <section className="flex flex-col gap-4 rounded-[20px] border-[1.5px] border-ink bg-white p-6 shadow-card">
                    {o.closed ? null : (
                        <span className="self-start rounded-full bg-lime px-2.5 py-1 text-[13px] font-semibold">{count > 0 ? t('ctaTag') : t('ctaTagFree')}</span>
                    )}
                    <h2 className="m-0 text-[22px] font-extrabold leading-tight">
                        {o.closed ? t('ctaClosedTitle') : count > 0 ? t('ctaTitle') : t('ctaTitleFree')}
                    </h2>
                    <p className="m-0 text-[15px] leading-relaxed text-ink-2">
                        {o.closed ? t('ctaClosedText') : count > 0 ? t('ctaText', { count }) : t('ctaTextNoFree')}
                    </p>
                    <GoogleCta to={o.closed ? undefined : inside} source="offer" />
                    <CtaNote />
                    <Link href="/auth/signup" data-track-label="offer_signup_email" className="hit text-center text-sm font-semibold text-ink-2 no-underline">
                        {tc('orEmail')}
                    </Link>
                    <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(inside)}`} className="hit text-center text-sm font-semibold no-underline">
                        {t('signIn')}
                    </Link>
                </section>
                <Button variant="secondary" onClick={copy}>
                    <Icon name="link" size={16} />
                    {copied ? t('copied') : t('copy')}
                </Button>
            </aside>
            {o.closed ? null : <OfferBar offer={o} />}
        </main>,
    )
}

// OfferBar is the phone's sticky sign-up bar: Google in one tap back to this offer, with the number of open topics of
// its company as the hook (the generic line until the company list answers, or when this is its only topic).
function OfferBar({ offer: o }: { offer: PublicJob }) {
    const tc = useTranslations('public.cta')
    const total = usePublicCompanyOffers(slug(o.company)).data?.total ?? 0
    const hint = total > 1 ? tc('barHintCompany', { count: total, company: o.company }) : tc('barHint')
    return <StickyCta to={`/jobs/${o.id}`} hint={hint} source="offer_bar" />
}

const Sep = () => (
    <span aria-hidden className="mx-1.5 inline-block rtl:-scale-x-100">
        ›
    </span>
)

// Source says where the offer comes from. For a PFE book topic, its page is shown blurred (job-api draws it too
// small to read), with the way to read it: an account.
function Source({ offer: o, id }: { offer: PublicJob; id: string }) {
    const t = useTranslations('public.offer')
    const [broken, setBroken] = useState(false)
    if (!o.book_title) {
        return (
            <section className="flex flex-col gap-2 rounded-[20px] border border-line-soft bg-white p-6">
                <h2 className="m-0 text-lg font-extrabold">{t('source')}</h2>
                <p className="m-0 text-[15px] text-ink-2">{t('sourceOther', { source: sourceName(o.source) })}</p>
            </section>
        )
    }
    const preview = o.pdf_page && !broken
    return (
        <section className="flex flex-col gap-5 rounded-[20px] border border-[#DAD3FF] bg-[#F7F6FF] p-5 sm:flex-row sm:items-center sm:p-6">
            <div
                aria-hidden
                className="relative h-[200px] w-[150px] flex-none self-center overflow-hidden rounded-xl border border-[#DAD3FF] bg-white sm:self-auto"
            >
                {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a page job-api draws too small to read
                    <img
                        src={`${getServiceBaseUrl('job')}/public/jobs/${id}/page`}
                        alt=""
                        onError={() => setBroken(true)}
                        className="h-full w-full scale-110 object-cover object-top blur-[3px]"
                    />
                ) : (
                    <div className="flex h-full flex-col gap-2 p-4 blur-[2px]">
                        <span className="h-6 w-3/4 rounded bg-ink" />
                        <span className="h-2 w-full rounded bg-line-strong" />
                        <span className="h-2 w-5/6 rounded bg-line-strong" />
                        <span className="mt-2 h-16 rounded bg-[#E7E3FF]" />
                        <span className="h-2 w-4/5 rounded bg-line-strong" />
                    </div>
                )}
                <span className="absolute inset-x-2 bottom-2 flex h-8 items-center justify-center rounded-lg bg-ink text-white">
                    <Icon name="lock" size={14} />
                </span>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-violet">{t('source')}</span>
                <h2 className="m-0 text-[20px] font-extrabold leading-tight">
                    {o.pdf_page ? t('sourcePage', { page: o.pdf_page, title: o.book_title }) : o.book_title}
                </h2>
                <p className="m-0 text-[15px] leading-relaxed text-ink-2">{t('sourceBookText')}</p>
                {o.closed ? null : (
                    <ButtonLink href="/auth/signup" data-track-label="offer_foot_signup" className="mt-1 self-start bg-violet hover:bg-violet-hover">
                        {t('readBook')}
                    </ButtonLink>
                )}
            </div>
        </section>
    )
}

// OtherTopics lists a few other open offers of the same company, then the lists of its company and its city.
function OtherTopics({ offer: o, city }: { offer: PublicJob; city: string }) {
    const t = useTranslations('public.offer')
    const tl = useTranslations('public.list')
    const company = slug(o.company)
    const others = (usePublicCompanyOffers(company).data?.items ?? []).filter((x) => x.id !== o.id).slice(0, OTHERS)
    const links = [
        company ? { href: `/offres/entreprise/${company}`, label: tl('moreFrom', { company: o.company }) } : null,
        slug(city) ? { href: `/offres/ville/${slug(city)}`, label: tl('moreAt', { city }) } : null,
    ].filter((l): l is { href: string; label: string } => l !== null)
    if (others.length === 0 && links.length === 0) return null
    return (
        <section className="flex flex-col gap-3">
            {others.length ? (
                <>
                    <h2 className="m-0 text-lg font-extrabold">{t('others', { company: o.company })}</h2>
                    <ul className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-3">
                        {others.map((x) => (
                            <li key={x.id}>
                                <Link
                                    href={`/offres/${x.id}`}
                                    className="flex h-full flex-col gap-1.5 rounded-2xl border border-line-soft bg-white p-4 text-ink no-underline hover:border-ink"
                                >
                                    <b className="text-[15px] leading-snug">{x.title}</b>
                                    <span className="text-[13px] text-ink-3">
                                        {[x.city || cityOf(x.location), ...(x.skills ?? []).slice(0, 1)].filter(Boolean).join(' · ')}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            ) : null}
            {links.length ? (
                <nav aria-label={links.map((l) => l.label).join(', ')} className="flex flex-wrap gap-x-5 gap-y-2">
                    {links.map((l) => (
                        <Link key={l.href} href={l.href} className="hit text-[15px] font-semibold">
                            {l.label}
                            <span aria-hidden className="ms-1 inline-block rtl:-scale-x-100">
                                →
                            </span>
                        </Link>
                    ))}
                </nav>
            ) : null}
        </section>
    )
}
