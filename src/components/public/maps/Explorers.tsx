'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { slug } from '@/lib/slug'
import type { PublicFacet } from '@/types/job'
import { COUNTRIES, GOVERNORATES, TUNISIA, WORLD } from './points'

const INK = '#101218'
const VIOLET = '#4B32E0'
const LIME = '#D6F25E'
const MAX_LABELS = 9

const govRadius = (n: number) => Math.max(4, Math.sqrt(n) * 1.55)
const countryRadius = (n: number) => Math.max(3.5, Math.sqrt(n) * 1.25)

type Box = { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// placeLabels picks, biggest first, the governorates whose name fits beside their bubble (on the end side, else the
// start side) without covering a name already placed or another small bubble: the crowded north-east keeps only
// what can be read, the rest shows on hover.
export function placeLabels(items: PublicFacet[], max = MAX_LABELS): Map<string, { x: number; y: number; anchor: 'start' | 'end' }> {
    const out = new Map<string, { x: number; y: number; anchor: 'start' | 'end' }>()
    const taken: Box[] = []
    // Every bubble but a name's own is in the way of that name.
    const bubbles = items.map((c) => {
        const [x, y] = GOVERNORATES[c.slug]
        const r = govRadius(c.count)
        return { slug: c.slug, box: { x: x - r, y: y - r, w: 2 * r, h: 2 * r }, big: r > 30 }
    })
    for (const c of items) {
        if (out.size >= max) break
        const [x, y] = GOVERNORATES[c.slug]
        const r = govRadius(c.count)
        const w = (c.name.length + String(c.count).length + 1) * 7.4
        for (const side of [1, -1] as const) {
            const lx = x + side * (r + 5)
            const box = { x: side === 1 ? lx : lx - w, y: y - 9, w, h: 18 }
            if (box.x < 2 || box.x + box.w > TUNISIA.w - 2) continue
            if (taken.some((t) => overlap(t, box))) continue
            // A big bubble (Tunis) may sit under a name: the name is drawn over it with a halo.
            if (bubbles.some((b) => b.slug !== c.slug && !b.big && overlap(b.box, box))) continue
            taken.push(box)
            out.set(c.slug, { x: lx, y: y + 4.5, anchor: side === 1 ? 'start' : 'end' })
            break
        }
    }
    return out
}

// lastLit puts the lit bubble last, so it is drawn over its neighbours.
const lastLit = (items: PublicFacet[], active: string | null) =>
    active ? [...items.filter((c) => c.slug !== active), ...items.filter((c) => c.slug === active)] : items

// Tip is the card over the hovered bubble: its name, its offers, its share, the way to them. Placed in percent of the
// map (r in map units) so it follows it at every width, under the bubble when it sits too high for room above.
function Tip(props: { x: number; y: number; w: number; h: number; r: number; title: string; lines: string[]; cta: string }) {
    const below = props.y / props.h < 0.28
    const gap = props.r + 8
    return (
        <div
            role="status"
            className="pointer-events-none absolute z-10 w-max max-w-[220px] rounded-xl border-[1.5px] border-ink bg-white px-3.5 py-2.5 shadow-pop"
            style={{
                left: `${(props.x / props.w) * 100}%`,
                top: `${((below ? props.y + gap : props.y - gap) / props.h) * 100}%`,
                transform: `translate(-50%, ${below ? '0' : '-100%'})`,
            }}
        >
            <b className="block text-[15px]">{props.title}</b>
            {props.lines.map((l) => (
                <span key={l} className="block text-[13px] text-ink-2">
                    {l}
                </span>
            ))}
            <span className="mt-1 block text-[12.5px] font-semibold text-violet">
                {props.cta} <span className="inline-block rtl:-scale-x-100">→</span>
            </span>
        </div>
    )
}

// TunisiaExplorer is the map of Tunisia beside the ranked list of governorates, both live: hovering a bubble, or
// hovering or focusing a row, lights the same governorate in both, with a card on the map; a click opens its page.
// The rows are the links (for the keyboard, touch and search engines); the bubbles only answer the mouse. The list
// can be narrowed by typing.
export function TunisiaExplorer({ items, total }: { items: PublicFacet[]; total: number }) {
    const t = useTranslations('public.cities')
    const format = useFormatter()
    const router = useRouter()
    const [active, setActive] = useState<string | null>(null)
    const [q, setQ] = useState('')
    const placed = items.filter((c) => GOVERNORATES[c.slug])
    const labels = placeLabels(placed)
    const want = slug(q)
    const shown = want ? items.filter((c) => c.slug.includes(want)) : items
    const max = items[0]?.count ?? 1
    const on = placed.find((c) => c.slug === active)
    const share = (n: number) => (total ? Math.round((n / total) * 100) : 0)

    return (
        <div className="grid gap-5 rounded-[20px] border border-line-soft bg-white p-4 sm:p-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
            <div className="relative mx-auto w-full max-w-[440px]" onMouseLeave={() => setActive(null)}>
                <figure className="relative m-0 w-full overflow-visible rounded-2xl bg-[#F7F8FA]" style={{ aspectRatio: `${TUNISIA.w} / ${TUNISIA.h}` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a static map drawn once for every page */}
                    <img src={TUNISIA.src} alt="" className="absolute inset-0 h-full w-full rounded-2xl" />
                    <svg viewBox={`0 0 ${TUNISIA.w} ${TUNISIA.h}`} role="img" aria-label={t('mapLabel')} className="absolute inset-0 h-full w-full">
                        {lastLit(placed, active).map((c) => {
                            const [x, y] = GOVERNORATES[c.slug]
                            const r = govRadius(c.count)
                            const lit = c.slug === active
                            return (
                                <g
                                    key={c.slug}
                                    data-place={c.slug}
                                    onMouseEnter={() => setActive(c.slug)}
                                    onClick={() => router.push(`/offres/ville/${c.slug}`)}
                                    className="cursor-pointer"
                                >
                                    {lit ? <circle cx={x} cy={y} r={r + 9} fill={LIME} fillOpacity={0.6} /> : null}
                                    <circle
                                        cx={x}
                                        cy={y}
                                        r={lit ? r + 2 : r}
                                        fill={lit ? INK : VIOLET}
                                        fillOpacity={active && !lit ? 0.3 : 0.78}
                                        stroke={lit ? LIME : '#FFFFFF'}
                                        strokeWidth={lit ? 3 : 1.5}
                                        className="transition-[fill-opacity,r] duration-150"
                                    />
                                    {/* A bubble smaller than a finger gets a wider invisible target. */}
                                    <circle cx={x} cy={y} r={Math.max(r, 14)} fill="transparent" />
                                </g>
                            )
                        })}
                        {placed.map((c) => {
                            const l = labels.get(c.slug)
                            if (!l) return null
                            return (
                                <text
                                    key={c.slug}
                                    x={l.x}
                                    y={l.y}
                                    textAnchor={l.anchor}
                                    fontSize={13}
                                    fontWeight={600}
                                    fill={INK}
                                    stroke="#F7F8FA"
                                    strokeWidth={3}
                                    paintOrder="stroke"
                                    opacity={active && active !== c.slug ? 0.35 : 1}
                                    aria-hidden
                                    className="pointer-events-none transition-opacity duration-150"
                                >
                                    {c.name}
                                    <tspan fill="#596070" fontWeight={500}>{` ${c.count}`}</tspan>
                                </text>
                            )
                        })}
                    </svg>
                    {on ? (
                        <Tip
                            x={GOVERNORATES[on.slug][0]}
                            y={GOVERNORATES[on.slug][1]}
                            w={TUNISIA.w}
                            h={TUNISIA.h}
                            r={govRadius(on.count)}
                            title={on.name}
                            lines={[t('offersCount', { count: on.count }), t('tipShare', { share: share(on.count) })]}
                            cta={t('seeOffers')}
                        />
                    ) : null}
                </figure>
                <div aria-hidden className="mt-3 flex items-center gap-3 text-xs text-ink-3">
                    {[10, 150, 1000].map((n) => (
                        <span key={n} className="flex items-center gap-1.5">
                            <span
                                className="rounded-full bg-violet"
                                style={{ width: Math.max(8, govRadius(n) * 0.6), height: Math.max(8, govRadius(n) * 0.6) }}
                            />
                            {format.number(n)}
                        </span>
                    ))}
                    <span className="ms-auto">{t('hoverHint')}</span>
                </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
                <label className="flex h-11 items-center gap-2.5 rounded-[12px] border border-line-strong bg-white px-3.5 focus-within:border-ink">
                    <Icon name="search" className="flex-none text-ink-3" />
                    <span className="sr-only">{t('search')}</span>
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder={t('search')}
                        className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
                    />
                </label>
                <div className="flex justify-between border-b border-line-soft pb-2 text-xs font-bold uppercase tracking-[.06em] text-ink-3">
                    <span>{t('headGov')}</span>
                    <span>{t('headOffers')}</span>
                </div>
                {shown.length === 0 ? <p className="m-0 text-[14.5px] text-ink-3">{t('noCity')}</p> : null}
                <ol className="m-0 flex list-none flex-col p-0" onMouseLeave={() => setActive(null)}>
                    {shown.map((c) => {
                        const rank = items.indexOf(c) + 1
                        const lit = c.slug === active
                        return (
                            <li key={c.slug}>
                                <Link
                                    href={`/offres/ville/${c.slug}`}
                                    onMouseEnter={() => setActive(c.slug)}
                                    onFocus={() => setActive(c.slug)}
                                    onBlur={() => setActive(null)}
                                    className={cn(
                                        'grid grid-cols-[26px_minmax(84px,110px)_minmax(0,1fr)_52px] items-center gap-3 rounded-lg px-1.5 py-2 text-[14.5px] text-ink no-underline transition-colors',
                                        lit && 'bg-fill text-violet',
                                    )}
                                >
                                    <span className="font-mono text-xs text-ink-3">{String(rank).padStart(2, '0')}</span>
                                    <span className="truncate font-semibold">{c.name}</span>
                                    <span className="h-2.5 overflow-hidden rounded-full bg-fill">
                                        <span
                                            className={cn('block h-full rounded-full transition-colors', lit ? 'bg-lime' : rank === 1 ? 'bg-ink' : 'bg-violet')}
                                            style={{ width: `${Math.max((c.count / max) * 100, 1.5)}%` }}
                                        />
                                    </span>
                                    <span className="text-end font-semibold">{format.number(c.count)}</span>
                                </Link>
                            </li>
                        )
                    })}
                </ol>
            </div>
        </div>
    )
}

// WorldExplorer is the map of the world with a bubble per country, and the countries as chips under it: hovering a
// bubble, or hovering or focusing a chip, lights both, with a card on the map. The chips are the links.
export function WorldExplorer({ countries, abroad }: { countries: PublicFacet[]; abroad: string | null }) {
    const t = useTranslations('public.cities')
    const format = useFormatter()
    const router = useRouter()
    const [active, setActive] = useState<string | null>(null)
    const placed = countries.filter((c) => COUNTRIES[c.slug]).sort((a, b) => b.count - a.count)
    const on = placed.find((c) => c.slug === active)
    const href = (c: PublicFacet) => (c.slug === 'tunisie' || !abroad ? '/offres' : `/offres/ville/${abroad}`)
    const total = countries.reduce((n, c) => n + c.count, 0)

    return (
        <div className="flex flex-col gap-4 rounded-[20px] border border-line-soft bg-white p-4 sm:p-5" onMouseLeave={() => setActive(null)}>
            <figure className="relative m-0 w-full rounded-2xl bg-[#F7F8FA]" style={{ aspectRatio: `${WORLD.w} / ${WORLD.h}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a static map drawn once for every page */}
                <img src={WORLD.src} alt="" className="absolute inset-0 h-full w-full rounded-2xl" />
                <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} role="img" aria-label={t('worldLabel')} className="absolute inset-0 h-full w-full">
                    {lastLit(placed, active).map((c) => {
                        const [x, y] = COUNTRIES[c.slug]
                        const r = countryRadius(c.count)
                        const lit = c.slug === active
                        return (
                            <g
                                key={c.slug}
                                data-place={c.slug}
                                onMouseEnter={() => setActive(c.slug)}
                                onClick={() => router.push(href(c))}
                                className="cursor-pointer"
                            >
                                {lit ? <circle cx={x} cy={y} r={r + 8} fill={LIME} fillOpacity={0.65} /> : null}
                                <circle
                                    cx={x}
                                    cy={y}
                                    r={r}
                                    fill={c.slug === 'tunisie' || lit ? INK : VIOLET}
                                    fillOpacity={active && !lit ? 0.3 : 0.78}
                                    stroke={lit ? LIME : '#FFFFFF'}
                                    strokeWidth={lit ? 2.5 : 1}
                                    className="transition-[fill-opacity] duration-150"
                                />
                                <circle cx={x} cy={y} r={Math.max(r, 12)} fill="transparent" />
                            </g>
                        )
                    })}
                </svg>
                {on ? (
                    <Tip
                        x={COUNTRIES[on.slug][0]}
                        y={COUNTRIES[on.slug][1]}
                        w={WORLD.w}
                        h={WORLD.h}
                        r={countryRadius(on.count)}
                        title={on.name}
                        lines={[
                            t('offersCount', { count: on.count }),
                            t('tipWorldShare', { share: total ? Math.max(1, Math.round((on.count / total) * 100)) : 0 }),
                        ]}
                        cta={on.slug === 'tunisie' ? t('seeOffers') : t('seeAbroad')}
                    />
                ) : null}
            </figure>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {countries.map((c) => {
                    const lit = c.slug === active
                    return (
                        <li key={c.slug}>
                            <Link
                                href={href(c)}
                                onMouseEnter={() => setActive(COUNTRIES[c.slug] ? c.slug : null)}
                                onFocus={() => setActive(COUNTRIES[c.slug] ? c.slug : null)}
                                onBlur={() => setActive(null)}
                                className={cn(
                                    'hit inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[14px] font-semibold text-ink no-underline transition-colors',
                                    lit
                                        ? 'border-ink bg-ink text-white hover:text-white'
                                        : c.slug === 'tunisie'
                                          ? 'border-ink bg-lime'
                                          : 'border-line bg-white',
                                )}
                            >
                                {c.name}
                                <span className={cn('font-medium', lit ? 'text-white/70' : 'text-ink-3')}>{format.number(c.count)}</span>
                            </Link>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
