import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ActivityScreen from '@/components/admin/ActivityScreen'
import StudentActivity from '@/components/admin/StudentActivity'
import type { ActivityRow } from '@/types/user'
import fr from '../../messages/fr.json'
import en from '../../messages/en.json'
import ar from '../../messages/ar.json'
import { AxiosError } from 'axios'

const state = vi.hoisted(() => ({
    overview: undefined as unknown,
    student: undefined as unknown,
    error: false,
    events: undefined as unknown,
    eventsLoading: false,
    eventsError: undefined as unknown,
    eventsArgs: undefined as unknown[] | undefined,
    subscribers: undefined as unknown,
    subscribersError: false,
    sub: undefined as unknown,
}))
vi.mock('@/hooks/useAdminActivity', () => ({
    useActiveSubscribers: () => ({ data: state.subscribers, isError: state.subscribersError }),
    useActivityOverview: () => ({ data: state.overview, isLoading: false, isError: state.error, isPlaceholderData: false }),
    useStudentActivity: () => ({ data: state.student, isLoading: false, isError: state.error }),
    useStudentActivityEvents: (...args: unknown[]) => {
        state.eventsArgs = args
        return { data: state.events, isLoading: state.eventsLoading, isError: !!state.eventsError, error: state.eventsError }
    },
}))
vi.mock('@/hooks/useAdminUsers', () => ({
    useStudentSubscription: () => ({ data: state.sub }),
}))

const render = (node: ReactNode, locale: 'fr' | 'en' | 'ar' = 'fr') =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : locale === 'en' ? en : ar} timeZone="Africa/Tunis">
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
                row('Amel', { last_login_at: '2027-01-10T08:00:00Z', last_active_at: '2027-01-10T07:00:00Z', active_days: 5, interactions: 120, last_page: '/jobs/:id' }),
                row('Bilel', { last_login_at: '2027-01-10T08:00:00Z' }),
                row('Chaima', { last_login_at: '2027-01-10T08:00:00Z', last_active_at: '2027-01-05T08:00:00Z', active_days: 1, interactions: 4, last_page: '/cv' }),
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

describe('Free / paid in the activity views', () => {
    const items = [
        row('Amel', { last_login_at: '2027-01-10T08:00:00Z', last_active_at: '2027-01-10T07:00:00Z', active_days: 5, interactions: 120 }),
        row('Bilel', { last_login_at: '2027-01-10T08:00:00Z' }),
        row('Chaima', { last_login_at: '2027-01-10T08:00:00Z', last_active_at: '2027-01-05T08:00:00Z', active_days: 1, interactions: 4 }),
    ]
    beforeEach(() => {
        state.error = false
        state.overview = { total: 3, page: 1, limit: 200, days: 30, items }
        state.subscribers = { total: 1, items: [{ user_id: 'Amel', plan_id: 'p1', plan_name: 'Mensuel', ends_at: '2027-02-01T00:00:00Z', granted: false }] }
        state.subscribersError = false
    })
    afterEach(() => {
        state.subscribers = undefined
        state.subscribersError = false
        state.sub = undefined
    })

    it('puts a pill on each student, shows the filter and the counts: Free is whoever is not in the list', () => {
        const html = render(<ActivityScreen />)
        expect(html.match(/data-plan="paid"/g)).toHaveLength(1)
        expect(html.match(/data-plan="free"/g)).toHaveLength(2)
        expect(html).toContain('Payant · Mensuel')
        expect(html).toContain('Free seulement')
        expect(html).toContain('Payants seulement')
        expect(html).toContain('2 Free, 1 payant, 1 jamais actif depuis l’enregistrement')
        expect(render(<ActivityScreen />, 'en')).toContain('2 Free, 1 paid, 1 never active since recording')
        expect(render(<ActivityScreen />, 'ar')).toContain('مدفوع')
    })
    it('hides the filter, the pills and the counts, and says so, when the list cannot be read (no wrong Free)', () => {
        state.subscribers = undefined
        state.subscribersError = true
        const html = render(<ActivityScreen />)
        expect(html).not.toContain('data-plan=')
        expect(html).not.toContain('Free seulement')
        expect(html).not.toContain('plan-counts')
        expect(html).toContain('Free ou payant : information indisponible')
        expect(html).toContain('href="/admin/users/Amel"')
    })
    it('shows nothing about the plan while the list is still loading', () => {
        state.subscribers = undefined
        const html = render(<ActivityScreen />)
        expect(html).not.toContain('data-plan=')
        expect(html).not.toContain('information indisponible')
    })
    it('shows the plan in the header of a student file: the plan name when paid, Free otherwise, nothing when unknown', () => {
        state.student = { user_id: 'u1', days: 30, items: [] }
        state.sub = { is_free: false, subscription: { id: 's1' }, plan: { name: 'Annuel' } }
        expect(render(<StudentActivity id="u1" />)).toContain('Payant · Annuel')
        state.sub = { is_free: true, subscription: null, plan: { name: 'Free' } }
        const free = render(<StudentActivity id="u1" />)
        expect(free).toContain('data-plan="free"')
        expect(free).not.toContain('Payant')
        state.sub = undefined
        expect(render(<StudentActivity id="u1" />)).not.toContain('data-plan=')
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
        expect(html.match(/<li /g)).toHaveLength(32)
        expect(html.match(/<button[^>]*aria-pressed="true"/g)).toHaveLength(2)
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

describe('the trail of the selected day', () => {
    const at = (time: string) => `2026-12-21T${time}Z`
    const student = {
        user_id: 'u1',
        days: 30,
        items: [
            { day: '2026-12-21', interactions: 12, pages: 3, last_page: '/applications', last_at: at('10:00:00') },
            { day: '2026-12-18', interactions: 2, pages: 1, last_page: '/jobs', last_at: '2026-12-18T10:00:00Z' },
        ],
    }
    const events = {
        user_id: 'u1',
        day: '2026-12-21',
        total: 120,
        items: [
            { at: at('10:00:00'), page: '/jobs', kind: 'page', label: '' },
            { at: at('10:00:20'), page: '/jobs', kind: 'button', label: 'offer_save_btn' },
            { at: at('10:00:45'), page: '/jobs', kind: 'tab', label: 'unlabelled' },
            { at: at('10:00:50'), page: '/jobs', kind: 'link', label: '/jobs/:id' },
            { at: at('10:01:00'), page: '/applications', kind: 'page', label: '' },
            { at: at('10:01:03'), page: '/applications', kind: 'button', label: 'brand_new_label' },
        ],
    }
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2026-12-21T12:00:00Z'))
        state.student = student
        state.events = undefined
        state.eventsLoading = false
        state.eventsError = undefined
        state.eventsArgs = undefined
    })
    afterEach(() => vi.useRealTimers())

    it('opens the latest active day by default and lists the pages and clicks in order, in Tunis time', () => {
        state.events = events
        const html = render(<StudentActivity id="u1" />)
        expect(state.eventsArgs?.slice(0, 2)).toEqual(['u1', '2026-12-21'])
        expect(html).toContain('Parcours du 21 décembre 2026')
        expect(html).toContain('>11:00:00<')
        expect(html).toContain('>11:01:03<')
        expect(html).toContain('Page vue')
        expect(html).toContain('Lien')
        expect(html).toContain('Sauvegarde une offre')
        expect(html).toContain('élément sans nom')
        expect(html).toContain('brand_new_label')
        expect(html).toContain('/jobs/:id')
        expect(html).toContain('Durée sur la page : 0:50')
        expect(html).toContain('Durée sur la page : 0:03')
        expect(html).toContain('Seuls les 6 premiers événements sur 120 sont affichés.')
        expect(html.indexOf('/jobs</code>')).toBeLessThan(html.indexOf('/applications</code>'))
    })

    it('asks for nothing when no day is active, and shows loading, empty, not-yet-available and error states', () => {
        state.student = { user_id: 'u1', days: 30, items: [] }
        render(<StudentActivity id="u1" />)
        expect(state.eventsArgs).toBeUndefined()
        state.student = student
        state.eventsLoading = true
        expect(render(<StudentActivity id="u1" />)).toContain('class="sk h-24')
        state.eventsLoading = false
        state.events = { user_id: 'u1', day: '2026-12-21', total: 0, items: [] }
        expect(render(<StudentActivity id="u1" />)).toContain('Aucun parcours détaillé ce jour-là')
        state.events = undefined
        state.eventsError = new AxiosError('missing', 'ERR_BAD_REQUEST', undefined, undefined, { status: 404 } as never)
        expect(render(<StudentActivity id="u1" />)).toContain('Le parcours détaillé n’est pas encore disponible.')
        state.eventsError = new AxiosError('boom', 'ERR_BAD_RESPONSE', undefined, undefined, { status: 500 } as never)
        const failed = render(<StudentActivity id="u1" />)
        expect(failed).toContain('Le parcours n’a pas pu être lu.')
        expect(failed).toContain('role="alert"')
    })

    it('speaks English and Arabic', () => {
        state.events = events
        const en = render(<StudentActivity id="u1" />, 'en')
        expect(en).toContain('Trail of December 21, 2026')
        expect(en).toContain('Saves an offer')
        expect(en).toContain('unnamed element')
        expect(render(<StudentActivity id="u1" />, 'ar')).toContain('عنصر بلا اسم')
    })
})
