import { describe, expect, it } from 'vitest'
import { PAY_CAUSES, causeOf } from '@/components/admin/payCodes'
import en from '../../messages/en.json'

describe('payment causes', () => {
    it('maps the bank codes, and leaves an unknown one out', () => {
        expect(causeOf('140')).toBe('cvv')
        expect(causeOf(116)).toBe('balance')
        expect(['100', '121', '903'].map(causeOf)).toEqual(['limit', 'limit', 'limit'])
        expect(causeOf('-2019')).toBe('secure3d')
        expect(causeOf('1')).toBeUndefined()
    })

    it('has a label for every cause', () => {
        for (const c of PAY_CAUSES) expect(en.admin).toHaveProperty(`payCause_${c}`)
    })
})
