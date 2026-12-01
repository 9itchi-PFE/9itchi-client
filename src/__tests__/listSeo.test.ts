import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { firstNames, placeOf, seasonYear } from '@/components/public/listSeo'
import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

const t = createTranslator({ locale: 'fr', messages: fr, namespace: 'public.list' })

describe('the season year', () => {
    it('is next year from August, in Tunis time', () => {
        expect(seasonYear(new Date('2026-11-30T12:00:00Z'))).toBe(2027)
        expect(seasonYear(new Date('2027-03-10T12:00:00Z'))).toBe(2027)
        expect(seasonYear(new Date('2027-07-31T23:30:00Z'))).toBe(2028)
        expect(seasonYear(new Date('2027-07-31T22:30:00Z'))).toBe(2027)
    })
})

describe('the search titles of the list pages', () => {
    it('name the year and the number of offers', () => {
        expect(t('seo.allTitle', { count: 612, year: 2027 })).toBe('Stage PFE Tunisie 2027 : 612 offres ouvertes')
        expect(t('seo.cityTitle', { count: 42, year: 2027, place: 'city', city: 'Sfax' })).toBe('Stage PFE à Sfax 2027 : 42 offres')
        expect(t('seo.bookTitle', { count: 1, year: 2027, company: 'Atlas Logiciel' })).toBe('PFE book Atlas Logiciel 2027 : 1 sujet')
    })

    it('never say « à Télétravail » or « à À l’étranger »', () => {
        expect(placeOf('teletravail')).toBe('remote')
        expect(placeOf('a-l-etranger')).toBe('abroad')
        expect(t('seo.cityTitle', { count: 3, year: 2027, place: 'remote', city: 'Télétravail' })).toBe('Stage PFE en télétravail 2027 : 3 offres')
        expect(t('cityTitle', { place: 'abroad', city: 'À l’étranger' })).toBe('Stage PFE à l’étranger')
        expect(t('cityIntro', { count: 2, place: 'remote', city: 'Télétravail' })).toBe('2 offres de stage PFE ouvertes en télétravail.')
    })

    it('list the first names on the page, or nothing', () => {
        const facet = (name: string) => ({ slug: name, name, count: 1 })
        expect(firstNames([facet('A'), facet('B'), facet('C'), facet('D')])).toBe('A, B, C…')
        expect(t('seo.companyDescription', { count: 2, company: 'X', skills: firstNames([facet('React')]) })).toBe(
            '2 stages PFE ouverts chez X : React. Lieu, durée et date limite. Postule en un clic.',
        )
        expect(t('seo.companyDescription', { count: 2, company: 'X', skills: firstNames([]) })).toBe(
            '2 stages PFE ouverts chez X. Lieu, durée et date limite. Postule en un clic.',
        )
    })

    it('read in every language', () => {
        for (const [locale, messages] of [
            ['en', en],
            ['ar', ar],
        ] as const) {
            const tr = createTranslator({ locale, messages, namespace: 'public.list' })
            for (const kind of ['city', 'book', 'company'] as const) {
                const key = kind === 'city' ? 'seo.cityTitle' : (`seo.${kind}Title` as const)
                expect(tr(key, { count: 5, year: 2027, place: 'city', city: 'Sfax', company: 'X' })).toContain('2027')
            }
        }
    })
})
