import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ActivityScreen from '@/components/admin/ActivityScreen'
import StudentActivity from '@/components/admin/StudentActivity'
import type { ActivityRow } from '@/types/user'
import fr from '../../messages/fr.json'
import en from '../../messages/en.json'

const state = vi.hoisted(() => ({ overview: undefined as unknown, student: undefined as unknown, error: false }))
vi.mock('@/hooks/useAdminActivity', () => ({
    useActivityOverview: () => ({ data: state.overview, isLoading: false, isError: state.error, isPlaceholderData: false }),
    useStudentActivity: () => ({ data: state.student, isLoading: false, isError: state.error }),
}))

const render = (node: ReactNode, locale: 'fr' | 'en' = 'fr') =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : en} timeZone="Africa/Tunis">
            {node}
        </NextIntlClientProvider>,
    )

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

describe('the activity overview', () => {
    beforeEach(() => {
        state.error = false
    })
    it('lists the students with their activity, highlights the one who signed in without doing anything and badges the stale ones', () => {
        state.overview = {
            total: 3,
            page: 1,
            limit: 200,
            days: 30,
            items: [
                row('Amel', { last_login_at: '2026-12-21T08:00:00Z', last_active_at: '2026-12-21T07:00:00Z', active_days: 5, interactions: 120, last_page: '/jobs/:id' }),
                row('Bilel', { last_login_at: '2026-12-21T08:00:00Z' }),
                row('Chaima', { last_login_at: '2026-12-21T08:00:00Z', last_active_at: '2026-12-10T08:00:00Z', active_days: 1, interactions: 4, last_page: '/cv' }),
            ],
        }
        const html = render(<ActivityScreen />)
        expect(html).toContain('Étudiants — activité')
        expect(html).toContain('/jobs/:id')
        expect(html.match(/data-idle="true"/g)).toHaveLength(1)
        // Bilel never did anything, Chaima's last click is 11 days older than her sign-in; Amel is fine.
        expect(html.match(/connecté sans activité<\/span>/g)).toHaveLength(2)
        expect(html).toContain('Jamais')
        expect(html).toContain('Dernière connexion : dernière ouverture de session')
        expect(html.indexOf('Amel')).toBeLessThan(html.indexOf('Chaima'))
        expect(html).toContain('href="/admin/users/Amel"')
    })
    it('speaks English, says so when there is no student or the report cannot be read', () => {
        state.overview = { total: 0, page: 1, limit: 200, days: 30, items: [] }
        expect(render(<ActivityScreen />, 'en')).toContain('Students — activity')
        state.overview = undefined
        state.error = true
        expect(render(<ActivityScreen />)).toContain('L’activité n’a pas pu être lue.')
    })
})

describe('the activity of one student', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2026-12-21T12:00:00Z'))
        state.error = false
    })
    afterEach(() => vi.useRealTimers())
    it('draws a bar per day with its figures, lists the active days and shows the tracking id with a copy button', () => {
        state.student = {
            user_id: 'u1',
            days: 30,
            items: [
                { day: '2026-12-21', interactions: 12, pages: 3, last_page: '/applications', last_at: '2026-12-21T10:00:00Z' },
                { day: '2026-12-18', interactions: 2, pages: 1, last_page: '/jobs', last_at: '2026-12-18T10:00:00Z' },
            ],
        }
        const html = render(<StudentActivity id="u1" trackingId="0123456789abcdef" />)
        expect(html).toContain('Activité des 30 derniers jours')
        expect(html).toContain('2 jours actifs · 14 interactions')
        expect(html.match(/<li /g)).toHaveLength(30)
        expect(html).toContain('21 déc. : 12 interactions, 3 pages, dernière page /applications')
        expect(html).toContain('20 déc. : aucune activité')
        expect(html).toContain('0123456789abcdef')
        expect(html).toContain('aria-label="Copier l’identifiant de suivi"')
        expect(html).toContain('Distinct ID')
    })
    it('says there is nothing to show, keeps the id, and reports a read failure', () => {
        state.student = { user_id: 'u1', days: 30, items: [] }
        const empty = render(<StudentActivity id="u1" trackingId="0123456789abcdef" />)
        expect(empty).toContain('Aucune activité enregistrée sur cette période.')
        expect(empty).toContain('0123456789abcdef')
        state.student = undefined
        state.error = true
        expect(render(<StudentActivity id="u1" />)).toContain('Cette partie n’a pas pu être lue.')
    })
})
