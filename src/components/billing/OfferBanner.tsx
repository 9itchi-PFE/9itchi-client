'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'
import { useMyOfferBanner } from '@/hooks/usePlans'
import { dinars } from './billing'
import type { Offer } from '@/types/plan'

const CLOSED = 'offer-banner-closed'

// parts splits a number of seconds into hours (not capped at 24), minutes and seconds, two digits each.
export function parts(seconds: number) {
    const left = Math.max(0, Math.floor(seconds))
    const p = (n: number) => String(n).padStart(2, '0')
    return { h: p(Math.floor(left / 3600)), m: p(Math.floor((left % 3600) / 60)), s: p(left % 60), left }
}

function Tile({ value, unit, className }: { value: string; unit: string; className: string }) {
    return (
        <>
            <span className={cn('min-w-10 rounded-lg px-2 py-[3px] text-center font-mono text-lg font-bold tabular-nums sm:min-w-11 sm:text-xl', className)}>{value}</span>
            <span className="me-1 text-xs sm:text-[13px]">{unit}</span>
        </>
    )
}

// OfferBanner counts down to the end of the offer that ends first (a promo code, a sale, a launch price), above the
// header of every student page. Closing it is remembered for that offer only.
export default function OfferBanner() {
    const t = useTranslations('billing')
    const locale = useLocale()
    const path = usePathname()
    const offer = useMyOfferBanner().data?.offer ?? null
    const [now, setNow] = useState(() => Date.now())
    const [closed, setClosed] = useState<string | null>(null)

    useEffect(() => {
        setClosed(window.localStorage.getItem(CLOSED))
    }, [])
    useEffect(() => {
        if (!offer) return
        const id = window.setInterval(() => setNow(Date.now()), 1000)
        return () => window.clearInterval(id)
    }, [offer])

    if (!offer || closed === offer.key || path.startsWith('/settings/billing')) return null
    const c = parts((new Date(offer.ends_at).getTime() - now) / 1000)
    if (c.left <= 0) return null

    const last = c.left < 3600
    const tone = last ? 'bg-ember text-ink' : offer.kind === 'promo' ? 'bg-ink text-white' : 'bg-violet text-white'
    const tile = last ? 'bg-ink text-white' : offer.kind === 'promo' ? 'bg-lime text-ink' : 'bg-white text-ink'
    const close = () => {
        window.localStorage.setItem(CLOSED, offer.key)
        setClosed(offer.key)
    }
    return (
        <div role="region" aria-label={t('offerBannerLabel')} className={cn('relative px-4 py-2.5 pe-14 print:hidden', tone)}>
            <div className="mx-auto flex max-w-[1376px] flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <span className="font-display text-base font-extrabold leading-[1.25] tracking-tightish sm:text-lg">{message(t, locale, offer, last)}</span>
                <span aria-hidden="true" className="flex items-center gap-1.5" dir="ltr">
                    <Tile value={c.h} unit={t('offerUnitH')} className={tile} />
                    <Tile value={c.m} unit={t('offerUnitM')} className={tile} />
                    <Tile value={c.s} unit={t('offerUnitS')} className={cn(tile, last && 'motion-safe:animate-pulse')} />
                </span>
                <span className="sr-only">{t('offerEndsIn', { hours: Number(c.h), minutes: Number(c.m) })}</span>
                <Link
                    href="/settings/billing"
                    className={cn(
                        'inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm font-semibold no-underline',
                        last ? 'bg-ink text-white shadow-[3px_3px_0_#fff]' : offer.kind === 'promo' ? 'bg-white text-ink shadow-[3px_3px_0_#D6F25E]' : 'bg-lime text-ink shadow-[3px_3px_0_#101218]',
                    )}
                >
                    {t('offerCta')}
                </Link>
            </div>
            <button
                type="button"
                onClick={close}
                aria-label={t('offerClose')}
                className="absolute end-2 top-1.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-current hover:bg-black/10"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                    <path d="M5 5l14 14M19 5L5 19" />
                </svg>
            </button>
        </div>
    )
}

function message(t: ReturnType<typeof useTranslations>, locale: string, o: Offer, last: boolean) {
    const key = o.kind === 'promo' ? 'offerPromo' : o.kind === 'sale' ? 'offerSale' : 'offerLaunch'
    return t(last ? `${key}Last` : key, { code: o.code ?? '', name: o.name ?? '', off: offerOff(t, locale, o) })
}

// offerOff writes what the offer takes off: « −16 % », « −5 DT » or both.
export function offerOff(t: ReturnType<typeof useTranslations>, locale: string, o: Offer) {
    const pct = o.percent > 0 ? t('offerPct', { percent: o.percent }) : ''
    const amt = o.amount ? t('offerAmt', { amount: dinars(o.amount, locale) }) : ''
    return amt && pct ? t('offerBoth', { amount: amt, percent: pct }) : amt || pct
}
