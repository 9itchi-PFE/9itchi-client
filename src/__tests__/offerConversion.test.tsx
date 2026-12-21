import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { rememberReturn, returnFromAddress, takeReturn } from '@/components/auth/shared/authReturn'
import { safeCallback } from '@/components/auth/shared/landing'
import PublicOffer from '@/components/public/PublicOffer'
import { CtaNote, GoogleCta, StickyCta } from '@/components/public/GoogleCta'
import fr from '../../messages/fr.json'

const hooks = vi.hoisted(() => ({
    job: { data: undefined as unknown, isLoading: false, isError: false },
    company: { data: undefined as unknown },
    plans: { data: undefined as unknown },
}))
vi.mock('@/hooks/useJobs', () => ({ usePublicJob: () => hooks.job, usePublicCompanyOffers: () => hooks.company }))
vi.mock('@/components/jobs/OfferCard', () => ({ CompanyBadge: () => null }))
vi.mock('@/hooks/usePlans', () => ({ usePlans: () => hooks.plans }))
vi.mock('@/components/ui/Toast', () => ({ useToast: () => vi.fn() }))
vi.mock('@/components/public/PublicHeader', () => ({ default: () => null, PublicFooter: () => null }))

const render = (node: ReactNode) =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Tunis">
            {node}
        </NextIntlClientProvider>,
    )

describe('the way back after Google or Microsoft', () => {
    const store = new Map<string, string>()
    beforeEach(() => {
        store.clear()
        vi.stubGlobal('sessionStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => store.set(k, v),
            removeItem: (k: string) => store.delete(k),
        })
    })
    afterEach(() => vi.unstubAllGlobals())

    it('gives the kept page back once', () => {
        rememberReturn('/jobs/42')
        expect(takeReturn()).toBe('/jobs/42')
        expect(takeReturn()).toBeNull()
    })
    it('forgets a page that is too old, another origin, or a previous one when there is none', () => {
        rememberReturn('/jobs/42', 0)
        expect(takeReturn(31 * 60 * 1000)).toBeNull()
        rememberReturn('//evil.example/x')
        expect(takeReturn()).toBeNull()
        rememberReturn('/jobs/1')
        rememberReturn(undefined)
        expect(takeReturn()).toBeNull()
    })
    it('only keeps same-site paths', () => {
        for (const bad of ['/\\evil.com', '//evil.com', '/\\/evil.com', 'https://evil.com', '/\t/evil.com', '/a\nb', '']) {
            rememberReturn(bad)
            expect(takeReturn(), bad).toBeNull()
        }
        store.set('auth_return', JSON.stringify({ path: '/\\evil.com', at: Date.now() }))
        expect(takeReturn()).toBeNull()
        expect(safeCallback('/ok?x=1')).toBe('/ok?x=1')
        rememberReturn('/ok?x=1')
        expect(takeReturn()).toBe('/ok?x=1')
    })
    it('reads the callbackUrl of the sign-in address', () => {
        expect(returnFromAddress('?callbackUrl=%2Fjobs%2F42')).toBe('/jobs/42')
        expect(returnFromAddress('')).toBeNull()
    })
})

describe('public sign-up CTA', () => {
    it('goes to Google and is counted as signup_cta with its source', () => {
        const html = render(<GoogleCta to="/jobs/42" source="offer" />)
        expect(html).toMatch(/href="[^"]*\/auth\/google"/)
        expect(html).toContain('data-track="signup_cta"')
        expect(html).toContain('data-track-label="offer"')
        expect(html).toContain(fr.public.cta.google)
    })
    it('reassures and puts the Google button in the phone bar', () => {
        expect(render(<CtaNote />)).toContain('pas de spam')
        const bar = render(<StickyCta hint="3 sujets ouverts chez Acme" source="offer_bar" />)
        expect(bar).toContain('lg:hidden')
        expect(bar).toContain('/auth/google')
        expect(bar).toContain('3 sujets ouverts chez Acme')
    })
})

describe('public offer side card', () => {
    const offer = { id: '42', company: 'Acme', title: 'Sujet', description: 'd', skills: [], closed: false, source: 'tanitjobs', city: 'Sfax', work_mode: 'onsite' }
    const free = (n: number) => ({ items: [{ price: 0, quotas: { free_applications: n } }] })

    it('promises no free application while the Free plan has none, and hooks on the company topics', () => {
        hooks.job.data = offer
        hooks.plans.data = free(0)
        hooks.company.data = { items: [], total: 4 }
        const html = render(<PublicOffer id="42" />)
        expect(html).toContain(fr.public.offer.ctaTitleFree)
        expect(html).toContain('fait partie de l’abonnement')
        expect(html).not.toContain('offerte')
        expect(html).toContain('4 sujets ouverts chez Acme')
    })
    it('states the free applications the plan gives, and falls back to the generic line without the company list', () => {
        hooks.plans.data = free(3)
        hooks.company.data = undefined
        const html = render(<PublicOffer id="42" />)
        expect(html).toContain('3 candidatures offertes')
        expect(html).toContain(fr.public.cta.barHint)
    })
    it('shows no phone bar on a closed offer', () => {
        hooks.job.data = { ...offer, closed: true }
        expect(render(<PublicOffer id="42" />)).not.toContain(fr.public.cta.barHint)
    })
})
