import { cn } from '@/lib/cn'
import type { PublicFacet } from '@/types/job'
import { COUNTRIES, GOVERNORATES, TUNISIA, WORLD } from './points'

const LABELS = 10
// Labels drawn to the start of their bubble, where the coast or the border leaves no room on the end side.
const LABEL_LEFT = new Set(['le-kef', 'kasserine', 'bizerte', 'jendouba', 'beja', 'siliana', 'gafsa', 'tozeur', 'kebili'])

const radius = (n: number) => Math.max(4, Math.sqrt(n) * 1.55)

// TunisiaMap draws the offers of each governorate as a bubble on the map of Tunisia, the biggest labelled. With
// focus, only that governorate stands out (the city page) and the others stay grey.
export function TunisiaMap({ cities, focus, label, className }: { cities: PublicFacet[]; focus?: string; label: string; className?: string }) {
    const placed = cities.filter((c) => GOVERNORATES[c.slug]).sort((a, b) => b.count - a.count)
    const labelled = new Set(placed.slice(0, LABELS).map((c) => c.slug))
    return (
        <figure className={cn('relative m-0 w-full overflow-hidden bg-[#F7F8FA]', className)} style={{ aspectRatio: `${TUNISIA.w} / ${TUNISIA.h}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static map drawn once for every page */}
            <img src={TUNISIA.src} alt="" className="absolute inset-0 h-full w-full" />
            <svg viewBox={`0 0 ${TUNISIA.w} ${TUNISIA.h}`} role="img" aria-label={label} className="absolute inset-0 h-full w-full">
                {placed.map((c) => {
                    const [x, y] = GOVERNORATES[c.slug]
                    const on = !focus || c.slug === focus
                    return (
                        <g key={c.slug}>
                            {focus && c.slug === focus ? <circle cx={x} cy={y} r={radius(c.count) + 10} fill="#D6F25E" fillOpacity={0.5} /> : null}
                            <circle
                                cx={x}
                                cy={y}
                                r={radius(c.count)}
                                fill={on ? '#4B32E0' : '#C9CDD6'}
                                fillOpacity={on ? 0.78 : 0.6}
                                stroke={focus && c.slug === focus ? '#101218' : '#FFFFFF'}
                                strokeWidth={focus && c.slug === focus ? 2 : 1.5}
                            />
                        </g>
                    )
                })}
                {placed
                    .filter((c) => (focus ? c.slug === focus : labelled.has(c.slug)))
                    .map((c) => {
                        const [x, y] = GOVERNORATES[c.slug]
                        const left = LABEL_LEFT.has(c.slug)
                        const dx = (left ? -1 : 1) * (radius(c.count) + 6)
                        return (
                            <text
                                key={c.slug}
                                x={x + dx}
                                y={y + 4}
                                textAnchor={left ? 'end' : 'start'}
                                fontSize={focus ? 18 : 13}
                                fontWeight={focus ? 700 : 600}
                                fill="#101218"
                                stroke="#F7F8FA"
                                strokeWidth={3}
                                paintOrder="stroke"
                            >
                                {c.name}
                                {focus ? null : (
                                    <tspan fill="#596070" fontWeight={500}>
                                        {` ${c.count}`}
                                    </tspan>
                                )}
                            </text>
                        )
                    })}
            </svg>
        </figure>
    )
}

// WorldMap draws the offers of each country as a bubble on a map of the world, Tunisia in ink.
export function WorldMap({ countries, label }: { countries: PublicFacet[]; label: string }) {
    const placed = countries.filter((c) => COUNTRIES[c.slug]).sort((a, b) => b.count - a.count)
    return (
        <figure className="relative m-0 w-full overflow-hidden rounded-2xl bg-[#F7F8FA]" style={{ aspectRatio: `${WORLD.w} / ${WORLD.h}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static map drawn once for every page */}
            <img src={WORLD.src} alt="" className="absolute inset-0 h-full w-full" />
            <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} role="img" aria-label={label} className="absolute inset-0 h-full w-full">
                {placed.map((c) => {
                    const [x, y] = COUNTRIES[c.slug]
                    return (
                        <circle
                            key={c.slug}
                            cx={x}
                            cy={y}
                            r={Math.max(3.5, Math.sqrt(c.count) * 1.25)}
                            fill={c.slug === 'tunisie' ? '#101218' : '#4B32E0'}
                            fillOpacity={0.75}
                            stroke="#FFFFFF"
                            strokeWidth={1}
                        >
                            <title>{`${c.name} · ${c.count}`}</title>
                        </circle>
                    )
                })}
            </svg>
        </figure>
    )
}
