import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import StudentsScreen from '@/components/admin/StudentsScreen'
import type { AdminUser } from '@/types/user'
import fr from '../../messages/fr.json'

const list = vi.hoisted(() => ({ items: [] as unknown[] }))
vi.mock('@/hooks/useAdminUsers', () => ({
    useAdminUsers: () => ({
        data: { items: list.items, total: list.items.length, page: 1, page_size: 20 },
        isLoading: false,
        isError: false,
        isPlaceholderData: false,
    }),
}))
vi.mock('@/hooks/useAdminActivity', () => ({
    useActiveSubscribers: () => ({ data: undefined, isError: false }),
}))

const student = (over: Partial<AdminUser>): AdminUser => ({
    id: 'u1',
    name: 'Ann',
    email: 'ann@example.com',
    role: 'candidate',
    status: 'active',
    language: 'fr',
    created_at: '2026-01-05T09:00:00Z',
    updated_at: '2026-01-05T09:00:00Z',
    ...over,
})

const render = () =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Tunis">
            <StudentsScreen />
        </NextIntlClientProvider>,
    )

describe('the students list', () => {
    it('shows the last connection with its day and hour, in Tunis time, instead of the sign-up day', () => {
        list.items = [student({ last_login_at: '2027-03-02T10:30:00Z' })]
        const html = render()
        expect(html).toContain('Dernière connexion')
        expect(html).not.toContain('Inscrit le')
        expect(html).toContain('2 mars 2027')
        expect(html).toMatch(/11:30/)
        expect(html).not.toContain('5 janv. 2026')
    })
    it('shows a dash for a student who never signed in', () => {
        list.items = [student({ last_login_at: null })]
        expect(render()).toContain('<span role="cell">–</span>')
    })
    it('shows the last activity next to the last connection, with a badge when the student signed in without using the app', () => {
        list.items = [
            student({ id: 'u1', last_login_at: '2027-03-02T10:30:00Z', last_active_at: '2027-03-02T10:00:00Z' }),
            student({ id: 'u2', last_login_at: '2027-03-02T10:30:00Z', last_active_at: null }),
        ]
        const html = render()
        expect(html).toContain('Dernière activité')
        expect(html).toContain('title="Dernière connexion : dernière ouverture de session')
        expect(html.match(/connecté sans activité<\/span>/g)).toHaveLength(1)
        expect(html).toContain('href="/admin/users/activity"')
    })
})
