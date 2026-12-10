import { describe, expect, it } from 'vitest'
import { parts } from '@/components/billing/OfferBanner'

describe('parts', () => {
    it('splits seconds into two-digit hours, minutes and seconds', () => {
        expect(parts(2 * 3600 + 14 * 60 + 37)).toMatchObject({ h: '02', m: '14', s: '37' })
    })
    it('does not cap the hours at 24', () => {
        expect(parts(30 * 3600).h).toBe('30')
    })
    it('never goes under zero', () => {
        expect(parts(-5)).toMatchObject({ h: '00', m: '00', s: '00', left: 0 })
    })
})
