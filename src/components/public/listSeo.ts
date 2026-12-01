import type { PublicFacet } from '@/types/job'

// The two « cities » job-api lists that are not places in Tunisia.
export const REMOTE = 'teletravail'
export const ABROAD = 'a-l-etranger'

// placeOf is what a city page stands for: remote work, abroad, or a city of its own (the messages read it).
export function placeOf(slug: string): 'remote' | 'abroad' | 'city' {
    return slug === REMOTE ? 'remote' : slug === ABROAD ? 'abroad' : 'city'
}

// seasonYear is the year of the PFE season students search for: from August on, next year's (Tunis time).
export function seasonYear(now = new Date()): number {
    const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: 'numeric' })
        .formatToParts(now)
        .filter((p) => p.type === 'year' || p.type === 'month')
        .map((p) => Number(p.value))
    return month >= 8 ? year + 1 : year
}

// firstNames is the first few names of a facet for a description (« A, B, C… »), or 'none' for the messages.
export function firstNames(items: PublicFacet[] | undefined, n = 3): string {
    const names = (items ?? []).map((i) => i.name).filter(Boolean)
    if (!names.length) return 'none'
    return names.slice(0, n).join(', ') + (names.length > n ? '…' : '')
}
