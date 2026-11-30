'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import LanguageSelect from '@/components/layouts/StudentLayout/LanguageSelect'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import type { PublicFacet } from '@/types/job'

// Section is the part of the public site a page belongs to: its entry in the header is underlined.
export type Section = 'offers' | 'cities' | 'companies' | 'how'

type Props = {
    // signInTo is where signing in leads back to.
    signInTo?: string
    active?: Section
    // cities and companies fill the « Villes » and « Entreprises » menus (most offers first); without them the
    // entries lead straight to the pages listing them all.
    cities?: PublicFacet[]
    companies?: PublicFacet[]
}

const MENU_ITEMS = 10
const link = 'hit flex items-center gap-1 px-3 text-[14.5px] font-medium text-ink-2 no-underline hover:text-ink'
const current = 'font-semibold text-ink shadow-[inset_0_-3px_0_theme(colors.ink)]'

// PublicHeader is the header of the pages anyone can open (home, offers, cities, companies, how it works): the
// sections, a menu of cities and one of companies, search, language, sign in and sign up. Under 1024px the sections
// fold into a menu opened by a button.
export default function PublicHeader({ signInTo, active, cities, companies }: Props) {
    const t = useTranslations('public.nav')
    const signIn = signInTo ? `/auth/signin?callbackUrl=${encodeURIComponent(signInTo)}` : '/auth/signin'
    const [open, setOpen] = useState<'cities' | 'companies' | 'phone' | null>(null)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const away = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null)
        }
        const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
        document.addEventListener('mousedown', away)
        document.addEventListener('keydown', esc)
        return () => {
            document.removeEventListener('mousedown', away)
            document.removeEventListener('keydown', esc)
        }
    }, [open])

    const sections: { key: Section; href: string; label: string; menu?: { items?: PublicFacet[]; kind: 'ville' | 'entreprise' } }[] = [
        { key: 'offers', href: '/offres', label: t('offers') },
        { key: 'cities', href: '/offres/villes', label: t('cities'), menu: { items: cities, kind: 'ville' } },
        { key: 'companies', href: '/offres/entreprises', label: t('companies'), menu: { items: companies, kind: 'entreprise' } },
        { key: 'how', href: '/comment-ca-marche', label: t('how') },
    ]

    return (
        <header ref={ref} className="sticky top-0 z-30 border-b border-line-soft bg-[rgba(255,255,255,.92)] backdrop-blur-[10px]">
            <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-8 lg:gap-7">
                <Link href="/" className="hit no-underline">
                    <Logo />
                </Link>
                <nav aria-label={t('label')} className="hidden h-16 items-stretch gap-1 lg:flex">
                    {sections.map((s) =>
                        s.menu?.items?.length ? (
                            <MenuEntry
                                key={s.key}
                                label={s.label}
                                active={active === s.key}
                                open={open === s.key}
                                onToggle={() => setOpen(open === s.key ? null : (s.key as 'cities' | 'companies'))}
                                title={s.key === 'cities' ? t('citiesTitle') : t('companiesTitle')}
                                items={s.menu.items}
                                kind={s.menu.kind}
                                all={{ href: s.href, label: s.key === 'cities' ? t('allCities') : t('allCompanies') }}
                                onPick={() => setOpen(null)}
                            />
                        ) : (
                            <Link
                                key={s.key}
                                href={s.href}
                                aria-current={active === s.key ? 'page' : undefined}
                                className={cn(link, active === s.key && current)}
                            >
                                {s.label}
                            </Link>
                        ),
                    )}
                    <Link href="/comment-ca-marche#faq" className={link}>
                        {t('faq')}
                    </Link>
                </nav>
                <div className="ms-auto flex items-center gap-2">
                    <Link
                        href="/offres#recherche"
                        aria-label={t('search')}
                        className="hit hidden h-10 w-10 items-center justify-center rounded-[10px] border border-line bg-white text-ink-2 hover:text-ink sm:flex"
                    >
                        <Icon name="search" />
                    </Link>
                    <span className="hidden lg:inline-block">
                        <LanguageSelect remember={false} />
                    </span>
                    <Link href={signIn} className="hit hidden px-2 text-[14.5px] font-semibold text-ink no-underline hover:text-ink lg:inline">
                        {t('signIn')}
                    </Link>
                    <ButtonLink href="/auth/signup" size="sm" className="h-10 whitespace-nowrap">
                        {t('signUp')}
                        <span className="hidden rounded-full bg-lime px-1.5 py-px text-[11px] font-bold text-ink sm:inline">{t('free')}</span>
                    </ButtonLink>
                    <button
                        type="button"
                        aria-expanded={open === 'phone'}
                        aria-controls="public-menu"
                        aria-label={open === 'phone' ? t('close') : t('menu')}
                        onClick={() => setOpen(open === 'phone' ? null : 'phone')}
                        className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-line bg-white text-ink lg:hidden"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                            {open === 'phone' ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                        </svg>
                    </button>
                </div>
            </div>
            {open === 'phone' ? (
                <div id="public-menu" className="border-t border-line-soft bg-white lg:hidden">
                    <nav aria-label={t('label')} className="mx-auto flex max-w-[1320px] flex-col px-4 py-2 sm:px-8">
                        {sections.map((s) => (
                            <Link
                                key={s.key}
                                href={s.href}
                                aria-current={active === s.key ? 'page' : undefined}
                                onClick={() => setOpen(null)}
                                className={cn(
                                    'flex items-center justify-between border-b border-line-soft py-3.5 text-[16px] font-semibold text-ink no-underline',
                                    active === s.key && 'text-violet',
                                )}
                            >
                                {s.label}
                                <span aria-hidden className="text-ink-3 rtl:-scale-x-100">
                                    ›
                                </span>
                            </Link>
                        ))}
                        <Link href="/comment-ca-marche#faq" onClick={() => setOpen(null)} className="py-3.5 text-[16px] font-semibold text-ink no-underline">
                            {t('faq')}
                        </Link>
                    </nav>
                    <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 pb-5 pt-2 sm:px-8">
                        <ButtonLink href="/auth/signup" size="lg">
                            {t('signUpFree')}
                        </ButtonLink>
                        <div className="flex items-center justify-between gap-3">
                            <Link href={signIn} className="hit text-[15px] font-semibold text-ink no-underline">
                                {t('signIn')}
                            </Link>
                            <LanguageSelect remember={false} />
                        </div>
                    </div>
                </div>
            ) : null}
        </header>
    )
}

// MenuEntry is a header entry that opens a panel of links: the cities (or companies) with the most offers, then
// the page listing them all.
function MenuEntry(props: {
    label: string
    active: boolean
    open: boolean
    onToggle: () => void
    onPick: () => void
    title: string
    items: PublicFacet[]
    kind: 'ville' | 'entreprise'
    all: { href: string; label: string }
}) {
    const id = useId()
    return (
        <div className="relative flex">
            <button
                type="button"
                aria-expanded={props.open}
                aria-controls={id}
                onClick={props.onToggle}
                className={cn(link, 'cursor-pointer border-0 bg-transparent font-[inherit]', props.active && current)}
            >
                {props.label}
                <Icon name="chevron" size={14} className={cn('text-ink-3 transition-transform', props.open && 'rotate-180')} />
            </button>
            {props.open ? (
                <div id={id} className="absolute start-0 top-full z-10 mt-2 w-[460px] rounded-2xl border-[1.5px] border-ink bg-white p-5 shadow-pop">
                    <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-ink-3">{props.title}</p>
                    <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-x-6 p-0">
                        {props.items.slice(0, MENU_ITEMS).map((f) => (
                            <li key={f.slug}>
                                <Link
                                    href={`/offres/${props.kind}/${f.slug}`}
                                    onClick={props.onPick}
                                    className="flex items-center justify-between gap-3 border-b border-line-soft py-2 text-[14.5px] text-ink no-underline hover:text-violet"
                                >
                                    <span className="truncate">{f.name}</span>
                                    <span className="text-[13px] text-ink-3">{f.count}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Link href={props.all.href} onClick={props.onPick} className="mt-4 inline-block text-[14px] font-semibold no-underline">
                        {props.all.label}{' '}
                        <span aria-hidden className="inline-block rtl:-scale-x-100">
                            →
                        </span>
                    </Link>
                </div>
            ) : null}
        </div>
    )
}

// PublicFooter closes the public pages: what 9itchi is, the ways in, the legal pages (terms, privacy, cookies,
// legal notice) and how to reach the team. On a phone the language is chosen here: the header has no room for it.
export function PublicFooter() {
    const t = useTranslations('public.footer')
    const year = new Date().getFullYear()
    const link = 'py-2 text-[14.5px] text-ink-2 no-underline hover:text-ink'
    const head = 'm-0 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-ink-3'
    return (
        <footer className="border-t border-line-soft bg-white">
            <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-12 sm:px-8 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
                <div className="flex flex-col gap-3">
                    <Link href="/" className="no-underline">
                        <Logo />
                    </Link>
                    <p className="m-0 max-w-[340px] text-[14.5px] leading-[1.55] text-ink-3">{t('about')}</p>
                </div>
                <nav aria-label={t('productTitle')} className="flex flex-col gap-0.5">
                    <h2 className={head}>{t('productTitle')}</h2>
                    <Link href="/offres" className={link}>
                        {t('offers')}
                    </Link>
                    <Link href="/offres/villes" className={link}>
                        {t('cities')}
                    </Link>
                    <Link href="/offres/entreprises" className={link}>
                        {t('companies')}
                    </Link>
                    <Link href="/comment-ca-marche" className={link}>
                        {t('how')}
                    </Link>
                    <Link href="/auth/signup" className={link}>
                        {t('signUp')}
                    </Link>
                    <Link href="/auth/signin" className={link}>
                        {t('signIn')}
                    </Link>
                    <Link href="/auth/forgot-password" className={link}>
                        {t('forgot')}
                    </Link>
                </nav>
                <nav aria-label={t('legalTitle')} className="flex flex-col gap-0.5">
                    <h2 className={head}>{t('legalTitle')}</h2>
                    <Link href="/terms-conditions" className={link}>
                        {t('terms')}
                    </Link>
                    <Link href="/privacy-policy" className={link}>
                        {t('privacy')}
                    </Link>
                    <Link href="/cookies" className={link}>
                        {t('cookies')}
                    </Link>
                    <Link href="/terms-conditions#legal-notice" className={link}>
                        {t('notice')}
                    </Link>
                </nav>
                <div className="flex flex-col gap-0.5">
                    <h2 className={head}>{t('contactTitle')}</h2>
                    <a href="mailto:contact@9itchi-pfe.com" className={link} dir="ltr">
                        contact@9itchi-pfe.com
                    </a>
                    <span className="text-[14.5px] text-ink-3">{t('place')}</span>
                </div>
            </div>
            <div className="border-t border-line-soft">
                <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-[13.5px] text-ink-3 sm:px-8">
                    <span>{t('copyright', { year })}</span>
                    <span className="sm:hidden">
                        <LanguageSelect remember={false} />
                    </span>
                </div>
            </div>
        </footer>
    )
}
