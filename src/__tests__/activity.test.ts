import { describe, expect, it } from 'vitest'
import { clock, eventLabel, filterByPlan, groupVisits, isPaid, kindPill, loginWithoutActivity, neverActive, planCounts, sortActivity, subscribersById, timeline, tunisDay, tunisTime } from '@/components/admin/activity'
import type { ActiveSubscriber } from '@/types/plan'
import type { ActivityRow } from '@/types/user'

describe('Free / paid helpers', () => {
    const sub = (user_id: string, over: Partial<ActiveSubscriber> = {}): ActiveSubscriber => ({
        user_id,
        plan_id: 'p1',
        plan_name: 'Mensuel',
        ends_at: '2027-02-01T00:00:00Z',
        granted: false,
        ...over,
    })
    const student = (id: string, over: Partial<ActivityRow> = {}) => ({ id, last_login_at: null, last_active_at: null, ...over }) as ActivityRow
    const rows = [student('a'), student('b'), student('c'), student('d', { last_login_at: '2027-01-10T08:00:00Z' })]
    const subs = subscribersById([sub('a'), sub('c', { plan_name: 'Annuel' })])

    it('matches a student to the running subscriptions by id: Free is anyone not listed', () => {
        expect(isPaid('a', subs)).toBe(true)
        expect(isPaid('b', subs)).toBe(false)
        expect(isPaid('zzz', subs)).toBe(false)
        expect(isPaid('a', subscribersById(undefined))).toBe(false)
    })
    it('keeps the subscription that ends last when a student is listed twice, and treats a granted row as Free', () => {
        const map = subscribersById([sub('a', { ends_at: '2027-03-01T00:00:00Z', plan_name: 'Annuel' }), sub('a'), sub('g', { granted: true })])
        expect(map.get('a')?.plan_name).toBe('Annuel')
        expect(isPaid('g', map)).toBe(false)
    })
    it('filters one side, keeps the order and the rows as they are', () => {
        expect(filterByPlan(rows, 'all', subs)).toBe(rows)
        expect(filterByPlan(rows, 'free', subs).map((r) => r.id)).toEqual(['b', 'd'])
        expect(filterByPlan(rows, 'paid', subs).map((r) => r.id)).toEqual(['a', 'c'])
        expect(filterByPlan([], 'paid', subs)).toEqual([])
    })
    it('counts Free, paid and the students never active since recording', () => {
        expect(planCounts(rows, subs)).toEqual({ free: 2, paid: 2, never: 1 })
        expect(planCounts([], subs)).toEqual({ free: 0, paid: 0, never: 0 })
        expect(planCounts(rows, subscribersById([]), '2027-02-01T00:00:00Z')).toEqual({ free: 4, paid: 0, never: 0 })
    })
})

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

describe('the trail of a day', () => {
    const ev = (at: string, page: string, kind: string, label = '') => ({ at, page, kind, label })

    it('reads an instant as Tunis time, HH:mm:ss, with two digits', () => {
        expect(tunisTime('2026-12-21T08:05:03Z')).toBe('09:05:03')
        expect(tunisTime('2026-12-21T23:30:00Z')).toBe('00:30:00')
        expect(tunisTime('nope')).toBe('–')
    })

    it('writes durations as m:ss, then h:mm:ss', () => {
        expect([0, 7, 65, 3599, 3725, -4].map(clock)).toEqual(['0:00', '0:07', '1:05', '59:59', '1:02:05', '0:00'])
    })

    it('groups consecutive events of a page into a visit, a route change opens a new one, with the time between first and last', () => {
        const visits = groupVisits([
            ev('2026-12-21T10:00:00Z', '/jobs', 'page'),
            ev('2026-12-21T10:00:20Z', '/jobs', 'button', 'offer_save_btn'),
            ev('2026-12-21T10:01:05Z', '/jobs', 'tab', 'jobs_tab_saved'),
            ev('2026-12-21T10:01:10Z', '/jobs/:id', 'page'),
            ev('2026-12-21T10:01:12Z', '/jobs', 'link', '/jobs'),
            ev('2026-12-21T10:03:00Z', '/jobs/:id', 'page'),
            ev('2026-12-21T10:03:00Z', '/jobs/:id', 'page'),
        ])
        expect(visits.map((v) => [v.page, v.items.length, v.seconds])).toEqual([
            ['/jobs', 3, 65],
            ['/jobs/:id', 1, 0],
            ['/jobs', 1, 0],
            ['/jobs/:id', 1, 0],
            ['/jobs/:id', 1, 0],
        ])
        expect(groupVisits([])).toEqual([])
    })

    it('sorts every kind into a page view, a click or a link pill', () => {
        expect(['page', 'link', 'click', 'button', 'tab', 'menu', 'toggle', 'summary', 'other', 'weird'].map(kindPill)).toEqual(['page', 'link', 'click', 'click', 'click', 'click', 'click', 'click', 'click', 'click'])
    })

    it('maps known fixed labels to their text, names an unlabelled element, and keeps anything else as is', () => {
        const known = (l: string) => ({ nav_jobs: 'Menu : Offres' })[l]
        expect(eventLabel('button', 'nav_jobs', known, 'sans nom')).toBe('Menu : Offres')
        expect(eventLabel('button', 'some_new_label', known, 'sans nom')).toBe('some_new_label')
        expect(eventLabel('button', 'unlabelled', known, 'sans nom')).toBe('sans nom')
        expect(eventLabel('link', '/jobs/:id', known, 'sans nom')).toBe('/jobs/:id')
        expect(eventLabel('link', 'nav_jobs', known, 'sans nom')).toBe('nav_jobs')
        expect(eventLabel('menu', 'Close', known, 'sans nom')).toBe('Close')
        expect(eventLabel('page', 'x', known, 'sans nom')).toBe('')
        expect(eventLabel('click', '', known, 'sans nom')).toBe('')
    })
})
