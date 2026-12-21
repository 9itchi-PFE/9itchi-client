import { describe, expect, it } from 'vitest'
import { loginWithoutActivity, neverActive, sortActivity, timeline, tunisDay } from '@/components/admin/activity'
import type { ActivityRow } from '@/types/user'

describe('loginWithoutActivity', () => {
    const login = '2026-12-20T10:00:00Z'
    const since = '2026-12-01T00:00:00Z'
    it('flags a sign-in that is more than a day newer than the last interaction, or with none at all', () => {
        expect(loginWithoutActivity(login, null, since)).toBe(true)
        expect(loginWithoutActivity(login, undefined, since)).toBe(true)
        expect(loginWithoutActivity(login, '2026-12-19T09:59:00Z', since)).toBe(true)
    })
    it('does not flag a recent interaction, an exact day, or a student who never signed in', () => {
        expect(loginWithoutActivity(login, '2026-12-19T10:00:00Z', since)).toBe(false)
        expect(loginWithoutActivity(login, '2026-12-20T09:00:00Z', since)).toBe(false)
        expect(loginWithoutActivity(login, '2026-12-21T09:00:00Z', since)).toBe(false)
        expect(loginWithoutActivity(null, null, since)).toBe(false)
        expect(loginWithoutActivity('not a date', null, since)).toBe(false)
    })
    it('does not flag a last sign-in from before activity was recorded', () => {
        expect(loginWithoutActivity('2026-11-30T10:00:00Z', null, since)).toBe(false)
        expect(loginWithoutActivity(login, null, '2026-12-21T00:00:00Z')).toBe(false)
    })
})

describe('tunisDay', () => {
    it('reads the Tunis calendar day, not the UTC one', () => {
        expect(tunisDay(new Date('2026-12-21T23:30:00Z'))).toBe('2026-12-22')
        expect(tunisDay(new Date('2026-12-21T12:00:00Z'))).toBe('2026-12-21')
    })
})

describe('timeline', () => {
    const day = (d: string, interactions: number) => ({ day: d, interactions, pages: 2, last_page: '/cv', last_at: `${d}T10:00:00Z` })
    it('gives one entry per day ending today, oldest first, zeros for the missing days', () => {
        const t = timeline([day('2026-12-21', 20), day('2026-12-19', 5)], 5, '2026-12-21')
        expect(t.map((d) => d.day)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'])
        expect(t.map((d) => d.interactions)).toEqual([0, 0, 5, 0, 20])
        expect(t[4]).toMatchObject({ pages: 2, lastPage: '/cv', height: 100 })
        expect(t[1]).toMatchObject({ pages: 0, lastPage: '', lastAt: null, height: 0 })
    })
    it('keeps a small day visible and crosses month and year ends', () => {
        const t = timeline([day('2026-01-01', 1), day('2025-12-31', 500)], 3, '2026-01-01')
        expect(t.map((d) => d.day)).toEqual(['2025-12-30', '2025-12-31', '2026-01-01'])
        expect(t[2].height).toBe(6)
    })
    it('is all zeros without any activity', () => {
        expect(timeline([], 30, '2026-12-21').every((d) => d.height === 0)).toBe(true)
    })
})

describe('sortActivity', () => {
    const row = (id: string, over: Partial<ActivityRow>): ActivityRow => ({
        id,
        name: id,
        email: `${id}@example.com`,
        email_verified: true,
        tracking_id: '0123456789abcdef',
        created_at: '2026-01-01T00:00:00Z',
        last_login_at: null,
        last_active_at: null,
        active_days: 0,
        interactions: 0,
        last_page: '',
        ...over,
    })
    const rows = [
        row('never', { last_login_at: '2026-12-20T00:00:00Z' }),
        row('busy', { last_active_at: '2026-12-10T00:00:00Z', active_days: 9, interactions: 300 }),
        row('recent', { last_active_at: '2026-12-20T00:00:00Z', active_days: 2, interactions: 10 }),
    ]
    it('sorts by the column, biggest first, never-active last, without touching the input', () => {
        expect(sortActivity(rows, 'last_active').map((r) => r.id)).toEqual(['recent', 'busy', 'never'])
        expect(sortActivity(rows, 'active_days').map((r) => r.id)).toEqual(['busy', 'recent', 'never'])
        expect(sortActivity(rows, 'interactions').map((r) => r.id)).toEqual(['busy', 'recent', 'never'])
        expect(rows.map((r) => r.id)).toEqual(['never', 'busy', 'recent'])
    })
    it('highlights only a student who signed in (since recording began) and never did anything', () => {
        const since = '2026-12-01T00:00:00Z'
        expect(rows.map((r) => neverActive(r, since))).toEqual([true, false, false])
        expect(neverActive(row('ghost', {}), since)).toBe(false)
        expect(neverActive(row('old', { last_login_at: '2026-11-20T00:00:00Z' }), since)).toBe(false)
    })
})
