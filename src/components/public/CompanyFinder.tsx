'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { CompanyBadge } from '@/components/jobs/OfferCard'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { slug } from '@/lib/slug'
import type { PublicFacet } from '@/types/job'

const STEP = 30
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

// first is the letter a company is filed under in the index (accents folded; a digit or a sign under « # »).
const first = (name: string) => {
    const c = slug(name).charAt(0).toUpperCase()
    return /[A-Z]/.test(c) ? c : '#'
}

// CompanyFinder is the grid of companies with open offers: a search field, « with a PFE book », an index by letter,
// and the cards (their topics, a bar against the company with the most, the PFE book tag), thirty at a time. Every
// company is in the page from the start, for search engines; the filters only hide cards.
export default function CompanyFinder({ items }: { items: PublicFacet[] }) {
    const t = useTranslations('public.companies')
    const [q, setQ] = useState('')
    const [book, setBook] = useState(false)
    const [letter, setLetter] = useState('')
    const [shown, setShown] = useState(STEP)
    const want = slug(q)
    const max = items[0]?.count ?? 1
    const keep = (c: PublicFacet) => (!want || c.slug.includes(want)) && (!book || (c.books ?? 0) > 0) && (!letter || first(c.name) === letter)
    const matching = items.filter(keep)
    const visible = new Set(matching.slice(0, shown).map((c) => c.slug))
    const letters = new Set(items.map((c) => first(c.name)))
    const reset = () => setShown(STEP)

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-line-soft bg-white p-3">
                <label className="flex h-11 min-w-0 flex-[1_1_260px] items-center gap-2.5 rounded-[12px] border border-line-strong px-3.5 focus-within:border-ink">
                    <Icon name="search" className="flex-none text-ink-3" />
                    <span className="sr-only">{t('search')}</span>
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => {
                            setQ(e.target.value)
                            reset()
                        }}
                        placeholder={t('search')}
                        className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
                    />
                </label>
                {[
                    { on: !book, label: t('all'), set: false },
                    { on: book, label: t('withBook'), set: true },
                ].map((b) => (
                    <button
                        key={b.label}
                        type="button"
                        aria-pressed={b.on}
                        onClick={() => {
                            setBook(b.set)
                            reset()
                        }}
                        className={cn(
                            'h-9 cursor-pointer rounded-full border px-3.5 text-[13.5px] font-semibold',
                            b.on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:border-ink',
                        )}
                    >
                        {b.label}
                    </button>
                ))}
            </div>
            <div role="group" aria-label={t('everyLetter')} className="scroll-hint-x flex gap-0.5 overflow-x-auto">
                {['', ...LETTERS, '#'].map((l) => (
                    <button
                        key={l || 'all'}
                        type="button"
                        aria-pressed={letter === l}
                        disabled={l !== '' && !letters.has(l)}
                        onClick={() => {
                            setLetter(l)
                            reset()
                        }}
                        className={cn(
                            'hit h-8 min-w-8 flex-none cursor-pointer rounded-lg border-0 px-2 text-[13.5px] font-semibold disabled:cursor-default disabled:text-ink-4',
                            letter === l ? 'bg-ink text-white' : 'bg-transparent text-ink hover:bg-fill',
                        )}
                    >
                        {l || t('everyLetter')}
                    </button>
                ))}
            </div>
            {matching.length === 0 ? <p className="m-0 text-[15px] text-ink-3">{t('none')}</p> : null}
            <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((c) => (
                    <li key={c.slug} className={cn(!visible.has(c.slug) && 'hidden')}>
                        <Link
                            href={`/offres/entreprise/${c.slug}`}
                            className="flex h-full flex-col gap-3.5 rounded-2xl border border-line-soft bg-white p-4 text-ink no-underline hover:border-ink"
                        >
                            <span className="flex items-center gap-3">
                                <CompanyBadge company={c.name} size={48} />
                                <b className="min-w-0 flex-1 truncate text-[15.5px]">{c.name}</b>
                                {c.books ? <span className="flex-none rounded-md bg-lime px-2 py-0.5 text-[11.5px] font-bold">{t('book')}</span> : null}
                            </span>
                            <span className="flex items-center gap-2.5">
                                <span className="h-1.5 flex-1 rounded-full bg-fill">
                                    <span className="block h-full rounded-full bg-violet" style={{ width: `${Math.max((c.count / max) * 100, 2)}%` }} />
                                </span>
                                <b className="text-[14px]">{t('topics', { count: c.count })}</b>
                            </span>
                            <span className="text-[13.5px] font-semibold text-violet">
                                {t('see')} <span className="inline-block rtl:-scale-x-100">→</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
            {matching.length > shown ? (
                <Button variant="secondary" className="self-center" onClick={() => setShown(shown + STEP)}>
                    {t('more')}
                </Button>
            ) : null}
        </div>
    )
}
