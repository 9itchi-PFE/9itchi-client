import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import AcquisitionCards from '@/components/admin/AcquisitionCards'
import fr from '../../messages/fr.json'

const state = vi.hoisted(() => ({ sources: undefined as unknown, funnel: undefined as unknown, subs: undefined as unknown, error: false }))
vi.mock('@/hooks/useAdminStats', () => ({
    useSourceStats: () => ({ data: state.sources, isError: state.error, isPlaceholderData: false }),
    useFunnelStats: () => ({ data: state.funnel, isError: state.error, isPlaceholderData: false }),
    useActiveSubscriptions: () => ({ data: state.subs, isError: state.error, isPlaceholderData: false }),
}))

const step = (count: number) => ({ count, rate: null })
const render = () =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Tunis">
            <AcquisitionCards range={{ from: '2026-12-01', to: '2026-12-30' }} />
        </NextIntlClientProvider>,
    )

describe('the acquisition cards of the stats page', () => {
    it('show the sources, the funnel with its shares, the small-cohort warning and the subscriptions note', () => {
        state.error = false
        state.sources = { sources: [{ source: 'unknown', metrics: { user_registered: { total: 8, series: [] } } }, { source: 'chatgpt', metrics: { user_registered: { total: 2, series: [] } } }] }
        state.funnel = {
            total: { source: 'all', registered: 40, first_cv: step(20), first_application: step(10), paid: step(2), revenue_millimes: 0 },
            sources: [
                { source: 'unknown', registered: 30, first_cv: step(15), first_application: step(9), paid: step(2), revenue_millimes: 0 },
                { source: 'chatgpt', registered: 10, first_cv: step(5), first_application: step(1), paid: step(0), revenue_millimes: 0 },
            ],
        }
        state.subs = { current: 12, series: [{ day: '2026-12-30', value: 11 }] }
        const html = render()
        expect(html).toContain('Inconnue')
        expect(html).toContain('ChatGPT')
        expect(html).toContain('(80%)')
        expect(html).toContain('20 · 50 % (50 %)')
        expect(html).toContain('2 · 20 % (5 %)')
        // Only the 10-student cohort is flagged, with the note under the table.
        expect(html.match(/Trop peu pour conclure/g)).toHaveLength(1)
        expect(html).toContain('Moins de 20 inscrits')
        expect(html).toContain('Les abonnements offerts ne sont pas comptés')
        expect(html).toContain('>12<')
        expect(html).toContain('>11<')
    })
    it('say so when nobody signed up, and when a report cannot be read', () => {
        state.sources = { sources: [] }
        state.funnel = { total: { source: 'all', registered: 0, first_cv: step(0), first_application: step(0), paid: step(0), revenue_millimes: 0 }, sources: [] }
        state.subs = { current: 0, series: [] }
        const html = render()
        expect(html).toContain('Aucune inscription sur la période.')
        expect(html).toContain('Aucun inscrit sur la période.')
        expect(html).not.toContain('<table')
        state.error = true
        state.sources = state.funnel = state.subs = undefined
        const failed = render()
        expect(failed).toContain('Impossible de lire l’entonnoir.')
        expect(failed).toContain('Impossible de lire les abonnements actifs.')
    })
})
