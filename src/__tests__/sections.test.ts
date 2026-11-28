import { describe, expect, it } from 'vitest'
import { canOpen, onboardingNext, opens, sectionsOf } from '@/lib/sections'

const free = { free_applications: 3, app_resumes: 0, app_books: 0, app_applications: 0, app_outreach: 0, app_alerts: 0, ai_matches_per_month: 0 }
const paid = { app_resumes: 1, app_books: 1, app_applications: 1, app_outreach: 1, app_alerts: 1 }

describe('sections', () => {
    it('maps each page to its section', () => {
        expect(sectionsOf('/resumes')).toEqual(['app_resumes'])
        expect(sectionsOf('/resumes/abc/check')).toEqual(['app_resumes'])
        expect(sectionsOf('/resumes/upload')).toEqual(['app_resumes'])
        expect(sectionsOf('/books/b1')).toEqual(['app_books'])
        expect(sectionsOf('/applications')).toEqual(['app_applications'])
        expect(sectionsOf('/emails/compose')).toEqual(['app_applications'])
        expect(sectionsOf('/jobs/j1/apply')).toEqual(['app_applications'])
        expect(sectionsOf('/outreach/link')).toEqual(['app_outreach'])
        expect(sectionsOf('/settings/alerts')).toEqual(['app_alerts'])
        expect(sectionsOf('/preferences')).toEqual(['app_alerts'])
        expect(sectionsOf('/settings/gmail')).toEqual(['app_applications', 'app_outreach'])
        for (const p of ['/jobs', '/jobs/j1', '/notifications', '/support', '/settings', '/settings/billing', '/resumesx']) expect(sectionsOf(p)).toEqual([])
    })

    it('lets a free student open only the offers and the always-open pages', () => {
        expect(canOpen('/jobs', free)).toBe(true)
        expect(canOpen('/jobs/j1', free)).toBe(true)
        expect(canOpen('/settings/billing', free)).toBe(true)
        for (const p of ['/resumes', '/books', '/applications', '/jobs/j1/apply', '/outreach', '/settings/alerts', '/settings/gmail'])
            expect(canOpen(p, free)).toBe(false)
    })

    it('opens everything to a paid student, an admin, and when the quotas are unknown', () => {
        for (const p of ['/resumes', '/books', '/applications', '/outreach', '/settings/gmail']) {
            expect(canOpen(p, paid)).toBe(true)
            expect(canOpen(p, free, true)).toBe(true)
            expect(canOpen(p, undefined)).toBe(true)
            expect(canOpen(p, {})).toBe(true)
        }
    })

    it('opens Gmail settings with either applications or outreach', () => {
        expect(canOpen('/settings/gmail', { ...free, app_outreach: 1 })).toBe(true)
        expect(canOpen('/settings/gmail', { ...free, app_applications: 1 })).toBe(true)
    })

    it('reads a closed key only at 0', () => {
        expect(opens(free, 'ai_matches_per_month')).toBe(false)
        expect(opens(free, 'ai_scores_per_day')).toBe(true)
        expect(opens({ app_books: 2 }, 'app_books')).toBe(true)
    })

    it('skips the closed sign-up steps', () => {
        expect(onboardingNext('/resumes/upload', free)).toBe('/jobs')
        expect(onboardingNext('/preferences', free)).toBe('/jobs')
        expect(onboardingNext('/resumes/upload', { app_resumes: 0 })).toBe('/preferences')
        expect(onboardingNext('/resumes/upload', paid)).toBeNull()
        expect(onboardingNext('/preferences', paid)).toBeNull()
    })
})
