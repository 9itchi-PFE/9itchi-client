import { describe, expect, it } from 'vitest'
import { funnelRows, isSmallCohort, sourceLabel, sourceRows, subscriptionFigures } from '@/components/admin/acquisition'
import type { FunnelReport, FunnelSource, SourcesReport } from '@/types/statistics'

const names = { all: 'Toutes', unknown: 'Inconnue', direct: 'Direct', other: 'Autres' }

const cohort = (source: string, registered: number, cv: number, app: number, paid: number): FunnelSource => ({
    source,
    registered,
    first_cv: { count: cv, rate: null },
    first_application: { count: app, rate: null },
    paid: { count: paid, rate: null },
    revenue_millimes: 0,
})

describe('source labels', () => {
    it('read the reserved sources, and unknown when there is none', () => {
        expect(sourceLabel('unknown', names)).toBe('Inconnue')
        expect(sourceLabel('', names)).toBe('Inconnue')
        expect(sourceLabel('all', names)).toBe('Toutes')
        expect(sourceLabel('direct', names)).toBe('Direct')
        expect(sourceLabel('other', names)).toBe('Autres')
    })
    it('write the known brands properly and keep any other name as stored', () => {
        expect(sourceLabel('chatgpt', names)).toBe('ChatGPT')
        expect(sourceLabel('linkedin', names)).toBe('LinkedIn')
        expect(sourceLabel('blog.example.tn', names)).toBe('blog.example.tn')
    })
})

describe('small cohorts', () => {
    it('are the ones under 20 sign-ups', () => {
        expect(isSmallCohort(19)).toBe(true)
        expect(isSmallCohort(0)).toBe(true)
        expect(isSmallCohort(20)).toBe(false)
    })
})

describe('sign-ups per source', () => {
    const metric = (total: number) => ({ user_registered: { total, series: [] } })
    it('rank the sources, give their share, and leave out the ones with no sign-up', () => {
        const report: SourcesReport = {
            from: '',
            to: '',
            sources: [
                { source: 'unknown', metrics: { first_cv: { total: 4, series: [] } } },
                { source: 'google', metrics: metric(3) },
                { source: 'direct', metrics: metric(1) },
                { source: 'bing', metrics: metric(1) },
            ],
        }
        const { rows, total } = sourceRows(report)
        expect(total).toBe(5)
        expect(rows.map((r) => [r.source, r.registrations, r.share])).toEqual([
            ['google', 3, 60],
            ['bing', 1, 20],
            ['direct', 1, 20],
        ])
        expect(sourceRows(undefined)).toEqual({ rows: [], total: 0 })
    })
})

describe('the funnel', () => {
    it('gives each step as a share of the one before and of the sign-ups, the total first', () => {
        const report: FunnelReport = {
            from: '',
            to: '',
            total: cohort('all', 60, 30, 15, 3),
            sources: [cohort('direct', 10, 5, 0, 0), cohort('google', 50, 25, 15, 3), cohort('bing', 0, 0, 0, 0)],
        }
        const rows = funnelRows(report)
        expect(rows.map((r) => r.source)).toEqual(['all', 'google', 'direct'])
        expect(rows[0].steps.map((s) => [s.count, s.ofPrevious, s.ofRegistered])).toEqual([
            [30, 50, 50],
            [15, 50, 25],
            [3, 20, 5],
        ])
        expect(rows.map((r) => r.small)).toEqual([false, false, true])
    })
    it('has no share when the step before is empty, and nothing when the report is missing', () => {
        const rows = funnelRows({ from: '', to: '', total: cohort('all', 4, 0, 0, 1), sources: [] })
        expect(rows[0].steps.map((s) => s.ofPrevious)).toEqual([0, null, null])
        expect(funnelRows(undefined)).toEqual([])
    })
})

describe('active subscriptions', () => {
    it('read now and the last day of the period', () => {
        expect(subscriptionFigures({ from: '', to: '', current: 7, series: [{ day: '2026-12-01', value: 5 }, { day: '2026-12-02', value: 6 }] })).toEqual({ current: 7, atEnd: 6 })
        expect(subscriptionFigures({ from: '', to: '', current: 2, series: [] })).toEqual({ current: 2, atEnd: null })
        expect(subscriptionFigures(undefined)).toBeUndefined()
    })
})
