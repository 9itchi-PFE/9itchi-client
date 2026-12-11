import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TRACK_EVENTS, pagePath, track, trackCheckoutReturn, trackDeclared } from '@/lib/track'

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

const clicked = (dataset: Record<string, string>) => ({ closest: () => ({ dataset }) }) as unknown as Element

describe('trackDeclared', () => {
    const spy = vi.fn()
    beforeEach(() => {
        spy.mockClear()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
    })
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('sends a data-track event with the page and its data-track-* attributes', () => {
        trackDeclared(clicked({ track: 'cta_click', trackLabel: 'hero_signin', trackPlanKey: 'year' }), '/')
        expect(spy).toHaveBeenCalledWith('cta_click', { page: '/', label: 'hero_signin', planKey: 'year' })
    })

    it('ignores an event that is not in the list, and a click outside any data-track', () => {
        trackDeclared(clicked({ track: 'steal_everything' }), '/')
        trackDeclared({ closest: () => null } as unknown as Element, '/')
        trackDeclared(null, '/')
        expect(spy).not.toHaveBeenCalled()
        expect(TRACK_EVENTS).toContain('checkout_return')
    })
})

describe('trackCheckoutReturn', () => {
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('counts the return once per payment id, with the verified status', () => {
        const spy = vi.fn()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
        trackCheckoutReturn('a1', 'failed')
        trackCheckoutReturn('a1', 'failed')
        trackCheckoutReturn('a2', 'completed')
        expect(spy.mock.calls).toEqual([
            ['checkout_return', { status: 'failed' }],
            ['checkout_return', { status: 'completed' }],
        ])
    })
})
