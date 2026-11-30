import { describe, expect, it } from 'vitest'
import { logoUrl, withLogo, withoutLogo } from '@/hooks/useJobs'
import type { CompanyLogo } from '@/types/logo'

const logo = (company: string, version: number): CompanyLogo => ({
    company,
    key: company.toLowerCase(),
    version,
    updated_at: '2026-11-30T21:10:41Z',
})

describe('the cached list of company logos', () => {
    it('takes a new logo at once, in place of the old one', () => {
        const items = withLogo([logo('Acme', 1), logo('Globex', 1)], logo('Acme', 2))
        expect(items.filter((l) => l.key === 'acme')).toEqual([logo('Acme', 2)])
        expect(items).toHaveLength(2)
        const byKey = new Map(items.map((l) => [l.key, l]))
        expect(logoUrl(byKey, 'Acme')).toContain('v=2')
    })
    it('adds a logo to an empty or unread list', () => {
        expect(withLogo(undefined, logo('Acme', 1))).toEqual([logo('Acme', 1)])
    })
    it('drops a removed logo, whatever the spacing or case of the name', () => {
        expect(withoutLogo([logo('Acme', 1), logo('Globex', 1)], '  ACME ')).toEqual([logo('Globex', 1)])
        expect(withoutLogo(undefined, 'Acme')).toBeUndefined()
    })
})
