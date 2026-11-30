'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useFormatter } from 'next-intl'
import { Icon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { slug } from '@/lib/slug'
import type { PublicFacet } from '@/types/job'

// CityFinder is the ranked list of governorates beside the map, each a link to its page with a bar for its share of
// offers, and a field that narrows the list as the student types (every city stays in the page for search engines).
export default function CityFinder({
    items,
    max,
    labels,
}: {
    items: PublicFacet[]
    max: number
    labels: { search: string; head: string; offers: string; none: string }
}) {
    const format = useFormatter()
    const [q, setQ] = useState('')
    const want = slug(q)
    const shown = want ? items.filter((c) => c.slug.includes(want)) : items
    return (
        <div className="flex min-w-0 flex-col gap-3">
            <label className="flex h-11 items-center gap-2.5 rounded-[12px] border border-line-strong bg-white px-3.5 focus-within:border-ink">
                <Icon name="search" className="flex-none text-ink-3" />
                <span className="sr-only">{labels.search}</span>
                <input
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={labels.search}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
                />
            </label>
            <div className="flex justify-between border-b border-line-soft pb-2 text-xs font-bold uppercase tracking-[.06em] text-ink-3">
                <span>{labels.head}</span>
                <span>{labels.offers}</span>
            </div>
            {shown.length === 0 ? <p className="m-0 text-[14.5px] text-ink-3">{labels.none}</p> : null}
            <ol className="m-0 flex list-none flex-col p-0">
                {shown.map((c) => {
                    const rank = items.indexOf(c) + 1
                    return (
                        <li key={c.slug}>
                            <Link
                                href={`/offres/ville/${c.slug}`}
                                className="grid grid-cols-[26px_minmax(84px,110px)_minmax(0,1fr)_52px] items-center gap-3 py-2 text-[14.5px] text-ink no-underline hover:text-violet"
                            >
                                <span className="font-mono text-xs text-ink-3">{String(rank).padStart(2, '0')}</span>
                                <span className="truncate font-semibold">{c.name}</span>
                                <span className="h-2.5 overflow-hidden rounded-full bg-fill">
                                    <span
                                        className={cn('block h-full rounded-full', rank === 1 ? 'bg-ink' : 'bg-violet')}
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
    )
}
