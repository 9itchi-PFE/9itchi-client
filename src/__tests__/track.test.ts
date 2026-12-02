import { afterEach, describe, expect, it, vi } from 'vitest'
import { pagePath, track } from '@/lib/track'

describe('track', () => {
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('does nothing without the Umami script', () => {
        expect(() => track('signup_done')).not.toThrow()
    })

    it('sends the event and its data to Umami', () => {
        const spy = vi.fn()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
        track('signup_cta', { page: '/offres' })
        expect(spy).toHaveBeenCalledWith('signup_cta', { page: '/offres' })
    })

    it('never lets an analytics failure reach the page', () => {
        ;(globalThis as unknown as { umami: { track: () => void } }).umami = {
            track: () => {
                throw new Error('blocked')
            },
        }
        expect(() => track('paywall_open')).not.toThrow()
    })
})

describe('pagePath', () => {
    it('folds ids so every offer is one page', () => {
        expect(pagePath('/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f')).toBe('/offres/:id')
        expect(pagePath('/offres/ville/tunis')).toBe('/offres/ville/tunis')
        expect(pagePath('')).toBe('/')
    })
})
