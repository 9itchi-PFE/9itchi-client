import type { PublicFacet, PublicFilters } from '@/types/job'

// What a public list page shows: all offers, or those of one city or one company.
export type ListKind = { kind: 'all' } | { kind: 'city'; facet: PublicFacet } | { kind: 'company'; facet: PublicFacet }

// basePath is the address of a list page without its page number.
export function basePath(k: ListKind): string {
    return k.kind === 'all' ? '/offres' : `/offres/${k.kind === 'city' ? 'ville' : 'entreprise'}/${k.facet.slug}`
}

// pageOf reads ?page=: a whole number from 2, else page 1 (anything else is the first page, never an error).
export const pageOf = (v?: string) => (v && /^[1-9]\d{0,3}$/.test(v) ? Number(v) : 1)

// SearchParams is what Next gives a page of its address's query.
export type SearchParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

// filtersOf reads the search and filters of a public list from its address; anything unknown is left out.
export function filtersOf(sp: SearchParams): PublicFilters {
    const f: PublicFilters = {}
    const q = one(sp.q).trim().slice(0, 100)
    if (q) f.q = q
    if (one(sp.paid) === '1') f.paid = true
    if (one(sp.remote) === '1') f.remote = true
    if (one(sp.book) === '1') f.book = true
    const months = one(sp.months)
    if (months === '1-3' || months === '4-6' || months === '7+') f.months = months
    if (one(sp.sort) === 'closing') f.sort = 'closing'
    return f
}

// filtered says whether a list is narrowed by a search or a filter (such a page is not indexed).
export const filtered = (f: PublicFilters) => Object.keys(f).length > 0

// query writes the filters as an address query (with its « ? », or "" when there is none) and the page from 2.
export function query(f: PublicFilters, page = 1): string {
    const p = new URLSearchParams()
    if (f.q) p.set('q', f.q)
    if (f.paid) p.set('paid', '1')
    if (f.remote) p.set('remote', '1')
    if (f.book) p.set('book', '1')
    if (f.months) p.set('months', f.months)
    if (f.sort === 'closing') p.set('sort', 'closing')
    if (page > 1) p.set('page', String(page))
    const s = p.toString()
    return s ? `?${s}` : ''
}

// pagePath is the address of page n of a list with its filters (page 1 has no number).
export const pagePath = (k: ListKind, n: number, f: PublicFilters = {}) => `${basePath(k)}${query(f, n)}`

// toggle is the filters with one filter switched on or off (the page goes back to 1).
export function toggle(f: PublicFilters, key: 'paid' | 'remote' | 'book' | 'months', months?: PublicFilters['months']): PublicFilters {
    const next = { ...f }
    if (key === 'months') {
        if (next.months === months) delete next.months
        else next.months = months
    } else if (next[key]) delete next[key]
    else next[key] = true
    return next
}

// pages is the page numbers a pager shows around the current one: the first, the last, two on each side, and null
// for the gaps (« 1 … 4 5 6 7 8 … 23 »).
export function pages(current: number, last: number): (number | null)[] {
    const out: (number | null)[] = []
    for (let n = 1; n <= last; n++) {
        if (n === 1 || n === last || Math.abs(n - current) <= 2) out.push(n)
        else if (out[out.length - 1] !== null) out.push(null)
    }
    return out
}
