import { describe, expect, it } from 'vitest'
import { filtered, filtersOf, pageOf, pagePath, pages, query, toggle } from '@/components/public/listPaths'
import { cityOf, slug } from '@/lib/slug'

describe('slug, as job-api names cities and companies', () => {
    it.each([
        ['Sfax', 'sfax'],
        [' Société  Générale ', 'societe-generale'],
        ['Ben Arous / Mégrine', 'ben-arous-megrine'],
        ["L'Ariana", 'l-ariana'],
        ['صفاقس', ''],
        ['Atlas-Logiciel S.A.R.L', 'atlas-logiciel-s-a-r-l'],
    ])('%s -> %s', (name, want) => expect(slug(name)).toBe(want))

    it('takes the city from a location, never the country or remote work', () => {
        expect(cityOf('Sfax, Tunisie')).toBe('Sfax')
        expect(cityOf('  La  Marsa ')).toBe('La Marsa')
        expect(cityOf('Tunisie')).toBe('')
        expect(cityOf('Télétravail')).toBe('')
    })
})

describe('list addresses', () => {
    it('reads ?page= as a page from 1, never an error', () => {
        expect(pageOf(undefined)).toBe(1)
        expect(pageOf('3')).toBe(3)
        expect(pageOf('0')).toBe(1)
        expect(pageOf('-2')).toBe(1)
        expect(pageOf('abc')).toBe(1)
    })

    it('gives page 1 no number', () => {
        const city = { kind: 'city' as const, facet: { slug: 'sfax', name: 'Sfax', count: 3 } }
        expect(pagePath({ kind: 'all' }, 1)).toBe('/offres')
        expect(pagePath({ kind: 'all' }, 2)).toBe('/offres?page=2')
        expect(pagePath(city, 1)).toBe('/offres/ville/sfax')
        expect(pagePath({ kind: 'company', facet: { slug: 'acme', name: 'Acme', count: 1 } }, 3)).toBe('/offres/entreprise/acme?page=3')
    })
})

describe('public list filters', () => {
    it('reads only the filters it knows from the address', () => {
        expect(filtersOf({ q: '  SolidWorks ', paid: '1', remote: '0', book: '1', months: '4-6', sort: 'closing', page: '2' })).toEqual({
            q: 'SolidWorks',
            paid: true,
            book: true,
            months: '4-6',
            sort: 'closing',
        })
        expect(filtersOf({ months: '2-5', sort: 'random', q: ['a', 'b'] })).toEqual({ q: 'a' })
        expect(filtered({})).toBe(false)
    })

    it('writes them back in the address, with the page', () => {
        const city = { kind: 'city' as const, facet: { slug: 'sfax', name: 'Sfax', count: 3 } }
        expect(pagePath(city, 2, { q: 'web app', paid: true })).toBe('/offres/ville/sfax?q=web+app&paid=1&page=2')
        expect(query({ sort: 'recent' })).toBe('')
        expect(toggle({ paid: true }, 'paid')).toEqual({})
        expect(toggle({ months: '4-6' }, 'months', '4-6')).toEqual({})
        expect(toggle({}, 'months', '4-6')).toEqual({ months: '4-6' })
    })

    it('shows the pages around the current one', () => {
        expect(pages(1, 3)).toEqual([1, 2, 3])
        expect(pages(6, 23)).toEqual([1, null, 4, 5, 6, 7, 8, null, 23])
        expect(pages(1, 10)).toEqual([1, 2, 3, null, 10])
    })
})
