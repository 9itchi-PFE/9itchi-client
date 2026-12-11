import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TRACK_EVENTS, autoClick, beforeSend, identify, isPublicPage, pagePath, resetUiErrors, track, trackCheckoutReturn, trackDeclared, trackUiError } from '@/lib/track'

describe('track', () => {
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('does nothing without the Umami script', () => {
        expect(() => track('signup_done')).not.toThrow()
    })

    it('sends the event and its data to Umami', () => {
        const spy = vi.fn()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
        track('signup_cta', { page: '/offres' })
        expect(spy).toHaveBeenCalledWith('signup_cta', { page: '/offres' })
    })

    it('never lets an analytics failure reach the page', () => {
        ;(globalThis as unknown as { umami: { track: () => void } }).umami = {
            track: () => {
                throw new Error('blocked')
            },
        }
        expect(() => track('paywall_open')).not.toThrow()
    })
})

describe('pagePath', () => {
    it('folds ids so every offer is one page', () => {
        expect(pagePath('/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f')).toBe('/offres/:id')
        expect(pagePath('/offres/ville/tunis')).toBe('/offres/ville/tunis')
        expect(pagePath('')).toBe('/')
    })
})

const clicked = (dataset: Record<string, string>) => ({ closest: () => ({ dataset }) }) as unknown as Element

describe('trackDeclared', () => {
    const spy = vi.fn()
    beforeEach(() => {
        spy.mockClear()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
    })
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('sends a data-track event with the page and its data-track-* attributes', () => {
        trackDeclared(clicked({ track: 'cta_click', trackLabel: 'hero_signin', trackPlanKey: 'year' }), '/')
        expect(spy).toHaveBeenCalledWith('cta_click', { page: '/', label: 'hero_signin', planKey: 'year' })
    })

    it('ignores an event that is not in the list, and a click outside any data-track', () => {
        trackDeclared(clicked({ track: 'steal_everything' }), '/')
        trackDeclared({ closest: () => null } as unknown as Element, '/')
        trackDeclared(null, '/')
        expect(spy).not.toHaveBeenCalled()
        expect(TRACK_EVENTS).toContain('checkout_return')
    })
})

describe('trackCheckoutReturn', () => {
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('counts the return once per payment id, with the verified status', () => {
        const spy = vi.fn()
        ;(globalThis as unknown as { umami: { track: typeof spy } }).umami = { track: spy }
        trackCheckoutReturn('a1', 'failed')
        trackCheckoutReturn('a1', 'failed')
        trackCheckoutReturn('a2', 'completed')
        expect(spy.mock.calls).toEqual([
            ['checkout_return', { status: 'failed' }],
            ['checkout_return', { status: 'completed' }],
        ])
    })
})

type Umami = { track: ReturnType<typeof vi.fn>; identify: ReturnType<typeof vi.fn> }
const withUmami = () => {
    const u: Umami = { track: vi.fn(), identify: vi.fn() }
    ;(globalThis as unknown as { umami: Umami }).umami = u
    return u
}

describe('beforeSend', () => {
    afterEach(() => identify(null))

    it('drops /admin pages and folds ids elsewhere', () => {
        expect(beforeSend('pageview', { url: '/admin/users/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f' })).toBe(false)
        expect(beforeSend('event', { url: 'https://9itchi-pfe.com/admin' })).toBe(false)
        expect(beforeSend('pageview', { url: '/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f' })).toEqual({ url: '/offres/:id' })
        expect(beforeSend('identify', {})).toEqual({})
    })

    it('drops everything while an admin is signed in', () => {
        identify({ role: 'admin', plan: 'admin', lang: 'fr' })
        expect(beforeSend('pageview', { url: '/offres' })).toBe(false)
        const u = withUmami()
        track('signup_cta')
        expect(u.track).not.toHaveBeenCalled()
        expect(u.identify).not.toHaveBeenCalled()
        delete (globalThis as unknown as { umami?: unknown }).umami
    })
})

describe('identify', () => {
    afterEach(() => {
        identify(null)
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('sends role, plan and language once, and again when one changes', () => {
        const u = withUmami()
        identify({ role: 'candidate', plan: 'free', lang: 'fr' })
        identify({ role: 'candidate', plan: 'free', lang: 'fr' })
        identify({ role: 'candidate', plan: 'premium', lang: 'fr' })
        expect(u.identify.mock.calls).toEqual([[{ role: 'candidate', plan: 'free', lang: 'fr' }], [{ role: 'candidate', plan: 'premium', lang: 'fr' }]])
    })

    it('waits for the script and never sends an id or an email', () => {
        identify({ role: 'candidate', plan: 'free', lang: 'ar' })
        const u = withUmami()
        identify({ role: 'candidate', plan: 'free', lang: 'ar' })
        expect(Object.keys(u.identify.mock.calls[0][0]).sort()).toEqual(['lang', 'plan', 'role'])
    })
})

// A stand-in for a DOM element: closest answers from the selectors it is given.
const el = (o: { declared?: boolean; ignore?: boolean; field?: boolean; a?: { href: string; label?: string }; button?: { text?: string; aria?: string; label?: string } }) => {
    const node = (attrs: Record<string, string | undefined>, text = '') => ({
        dataset: { trackLabel: attrs.label },
        getAttribute: (n: string) => (n === 'href' ? attrs.href : n === 'aria-label' ? attrs.aria : null) ?? null,
        textContent: text,
    })
    const a = o.a && node(o.a)
    const b = o.button && node({ aria: o.button.aria, label: o.button.label }, o.button.text)
    const found: Record<string, unknown> = {
        '[data-track]': o.declared ? {} : null,
        '[data-track-ignore]': o.ignore ? {} : null,
        'input, textarea, select': o.field ? {} : null,
        'a[href]': a ?? null,
        'button, [role="button"]': b ?? null,
    }
    return { closest: (s: string) => found[s] ?? null } as unknown as Element
}

describe('autoClick', () => {
    let u: Umami
    beforeEach(() => {
        u = withUmami()
    })
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
    })
    const O = 'https://9itchi-pfe.com'

    it('counts a link by its folded path, without query or fragment, and flags an external one', () => {
        autoClick(el({ a: { href: '/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f?q=secret#x', label: 'hero_signup' } }), '/', O)
        autoClick(el({ a: { href: 'https://example.com/private/path?x=1' } }), '/', O)
        autoClick(el({ a: { href: 'mailto:a@b.tn' } }), '/', O)
        expect(u.track.mock.calls).toEqual([
            ['link_click', { page: '/', to: '/offres/:id', external: 0, label: 'hero_signup' }],
            ['link_click', { page: '/', to: 'example.com', external: 1 }],
        ])
    })

    it('labels a button by data-track-label, then aria-label, then its text cut to 40 characters', () => {
        autoClick(el({ button: { label: 'save', aria: 'Save', text: 'Save it' } }), '/jobs', O)
        autoClick(el({ button: { aria: 'Close', text: 'x' } }), '/jobs', O)
        autoClick(el({ button: { text: '  A very   long label that goes on and on and on forever  ' } }), '/jobs', O)
        expect(u.track.mock.calls.map((c) => c[1].label)).toEqual(['save', 'Close', 'A very long label that goes on and on an'])
    })

    it('stays silent for data-track-ignore, fields, declared events and ignored pages', () => {
        autoClick(el({ ignore: true, button: { text: 'Jane Doe' } }), '/jobs', O)
        autoClick(el({ field: true, button: { text: 'x' } }), '/jobs', O)
        autoClick(el({ declared: true, a: { href: '/offres' } }), '/jobs', O)
        for (const page of ['/admin', '/admin/users/:id', '/support', '/resumes/:id', '/emails/compose', '/settings']) {
            autoClick(el({ button: { text: 'Save' } }), page, O)
        }
        expect(u.track).not.toHaveBeenCalled()
        autoClick(el({ button: { text: 'Save' } }), '/settings/billing', O)
        expect(u.track).toHaveBeenCalledTimes(1)
    })
})

describe('trackUiError', () => {
    beforeEach(() => resetUiErrors())
    afterEach(() => delete (globalThis as unknown as { umami?: unknown }).umami)

    it('counts the same (where, code) once per 30 seconds, with ids folded and no message', () => {
        const u = withUmami()
        const at = '/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f'
        trackUiError(500, 'job', 0, at)
        trackUiError(500, 'job', 10_000, at)
        trackUiError(502, 'job', 10_000, at)
        trackUiError(500, 'job', 31_000, at)
        expect(u.track.mock.calls).toEqual([
            ['ui_error', { where: '/offres/:id', code: 500, service: 'job' }],
            ['ui_error', { where: '/offres/:id', code: 502, service: 'job' }],
            ['ui_error', { where: '/offres/:id', code: 500, service: 'job' }],
        ])
    })

    it('stops at 20 per page load', () => {
        const u = withUmami()
        for (let i = 0; i < 30; i++) trackUiError(`e${i}`, undefined, 0, '/x')
        expect(u.track).toHaveBeenCalledTimes(20)
    })
})

describe('isPublicPage', () => {
    it('is the public pages only', () => {
        expect(['/', '/offres', '/offres/:id', '/comment-ca-marche'].every(isPublicPage)).toBe(true)
        expect(['/jobs', '/offresx', '/admin'].some(isPublicPage)).toBe(false)
    })
})
