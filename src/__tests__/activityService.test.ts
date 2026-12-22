import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canPing } from '@/lib/activity'
import { identify, identityFor } from '@/lib/track'
import ActivityService from '@/services/ActivityService'
import { setAuthToken } from '@/services/ApiService'

describe('canPing', () => {
    it('pings a signed-in student only', () => {
        expect(canPing('candidate', 'tok')).toBe(true)
        expect(canPing('candidate', undefined)).toBe(false)
        expect(canPing('admin', 'tok')).toBe(false)
        expect(canPing(undefined, 'tok')).toBe(false)
    })
})

describe('ActivityService.pingOnLeave', () => {
    const fetchMock = vi.fn()
    beforeEach(() => {
        fetchMock.mockReset()
        fetchMock.mockResolvedValue({ status: 204 })
        vi.stubGlobal('fetch', fetchMock)
    })
    afterEach(() => {
        setAuthToken(undefined)
        vi.unstubAllGlobals()
    })

    it('sends nothing without a token (sendBeacon could not carry one either)', () => {
        ActivityService.pingOnLeave('/jobs', 3)
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('sends a keepalive POST with the bearer token and only page + interactions', () => {
        setAuthToken('tok')
        ActivityService.pingOnLeave('/jobs/:id', 3)
        const [url, init] = fetchMock.mock.calls[0]
        expect(String(url)).toMatch(/\/users\/me\/activity$/)
        expect(init).toMatchObject({ method: 'POST', keepalive: true, headers: { Authorization: 'Bearer tok' } })
        expect(JSON.parse(init.body)).toEqual({ page: '/jobs/:id', interactions: 3 })
    })

    it('adds the events to the body only when there are some, an empty label left out', () => {
        setAuthToken('tok')
        ActivityService.pingOnLeave('/jobs', 2, [
            { at: 5, page: '/jobs', kind: 'page' },
            { at: 6, page: '/jobs', kind: 'button', label: 'offer_save_btn' },
        ])
        expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
            page: '/jobs',
            interactions: 2,
            events: [
                { at: 5, page: '/jobs', kind: 'page' },
                { at: 6, page: '/jobs', kind: 'button', label: 'offer_save_btn' },
            ],
        })
    })

    it('stops asking once account-api answered 404, and a failure is silent', async () => {
        setAuthToken('tok')
        fetchMock.mockRejectedValueOnce(new Error('offline'))
        expect(() => ActivityService.pingOnLeave('/jobs', 1)).not.toThrow()
        await Promise.resolve()
        fetchMock.mockResolvedValue({ status: 404 })
        ActivityService.pingOnLeave('/jobs', 1)
        await new Promise((r) => setTimeout(r, 0))
        fetchMock.mockClear()
        ActivityService.pingOnLeave('/jobs', 1)
        expect(fetchMock).not.toHaveBeenCalled()
    })
})

describe('identityFor', () => {
    afterEach(() => identify(null))

    it('waits for the plan and for /users/me, then gives the traits with the tracking_id', () => {
        const base = { role: 'candidate', lang: 'fr' }
        expect(identityFor({ ...base, meSettled: true })).toBeUndefined()
        expect(identityFor({ ...base, plan: 'free', meSettled: false })).toBeUndefined()
        expect(identityFor({ ...base, plan: 'free', meSettled: true, trackingId: '0123456789abcdef' })).toEqual({ role: 'candidate', plan: 'free', lang: 'fr', trackingId: '0123456789abcdef' })
        expect(identityFor({ ...base, plan: 'free', meSettled: true })).toEqual({ role: 'candidate', plan: 'free', lang: 'fr' })
    })

    it('is null when signed out, and an admin never carries a tracking_id', () => {
        expect(identityFor({ lang: 'fr', meSettled: false })).toBeNull()
        expect(identityFor({ role: 'admin', lang: 'fr', meSettled: true, trackingId: '0123456789abcdef' })).toEqual({ role: 'admin', plan: 'admin', lang: 'fr' })
    })

    it('identifies once: the same identity again does nothing', () => {
        const umami = { track: vi.fn(), identify: vi.fn() }
        ;(globalThis as unknown as { umami: unknown }).umami = umami
        const who = identityFor({ role: 'candidate', plan: 'free', lang: 'fr', meSettled: true, trackingId: '0123456789abcdef' })!
        identify(who)
        identify({ ...who })
        expect(umami.identify).toHaveBeenCalledTimes(1)
        delete (globalThis as unknown as { umami?: unknown }).umami
    })
})
