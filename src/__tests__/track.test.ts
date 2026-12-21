import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { TRACK_EVENTS, autoClick, beforeSend, checkoutFailReason, identify, isBot, isPublicPage, pagePath, quotaReasonOf, resetUiErrors, searchBucket, track, trackAuthStart, trackCheckoutFailed, trackCheckoutReturn, trackDeclared, trackOfferSearch, trackQuotaHit, trackSigninDone, trackUiError } from '@/lib/track'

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

describe('bots', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('flags an automated browser and the usual crawlers, not a phone with bot in its name', () => {
        expect(isBot('Mozilla/5.0', true)).toBe(true)
        expect(isBot('Mozilla/5.0 (Linux; Android 12) HeadlessChrome/120.0 Safari/537.36')).toBe(true)
        expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
        expect(isBot('python-requests/2.31')).toBe(true)
        expect(isBot('Mozilla/5.0 (Linux; Android 11; CUBOT X30) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36', false)).toBe(false)
        expect(isBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36', false)).toBe(false)
    })

    it('beforeSend drops every payload of a bot', () => {
        vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0', webdriver: true })
        expect(beforeSend('pageview', { url: '/offres' })).toBe(false)
        vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Chrome/120.0', webdriver: false })
        expect(beforeSend('pageview', { url: '/offres' })).toEqual({ url: '/offres' })
    })
})

describe('new events', () => {
    const store = () => {
        const m = new Map<string, string>()
        return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    }
    afterEach(() => {
        vi.unstubAllGlobals()
        delete (globalThis as unknown as { umami?: unknown }).umami
    })

    it('names the provider of an OAuth sign-in, with no signup_done unless the account is new', () => {
        vi.stubGlobal('sessionStorage', store())
        const u = withUmami()
        trackAuthStart('signin', 'google')
        u.track.mockClear()
        trackSigninDone()
        trackAuthStart('signin', 'google')
        u.track.mockClear()
        trackSigninDone()
        expect(u.track.mock.calls).toEqual([['signin_done', { provider: 'google' }]])
        trackSigninDone('password')
        expect(u.track).toHaveBeenLastCalledWith('signin_done', { provider: 'password' })
    })

    it('a new OAuth account sends signup_done with the provider and no inferred flag', () => {
        vi.stubGlobal('sessionStorage', store())
        const u = withUmami()
        trackAuthStart('signin', 'microsoft')
        u.track.mockClear()
        trackSigninDone(undefined, true)
        expect(u.track.mock.calls).toEqual([
            ['signin_done', { provider: 'microsoft' }],
            ['signup_done', { provider: 'microsoft' }],
        ])
        u.track.mockClear()
        trackSigninDone(undefined, true)
        expect(u.track.mock.calls).toEqual([
            ['signin_done', { provider: 'oauth' }],
            ['signup_done', { provider: 'oauth' }],
        ])
    })

    it('reads the quota reason from the lock keys', () => {
        expect(quotaReasonOf(['app_books'])).toBe('books')
        expect(quotaReasonOf(['app_resumes'])).toBe('cv_export')
        expect(quotaReasonOf(['app_applications'])).toBe('apply')
        expect(quotaReasonOf(['ai_scores_per_day'])).toBe('ai')
        expect(quotaReasonOf(['app_outreach', 'app_applications'])).toBe('outreach')
        expect(quotaReasonOf(['app_alerts'])).toBe('alerts')
        expect(quotaReasonOf(['nope'])).toBeUndefined()
        const u = withUmami()
        trackQuotaHit('apply', '/jobs')
        expect(u.track).toHaveBeenCalledWith('quota_hit', { reason: 'apply', page: '/jobs' })
    })

    it('says why a checkout failed from the HTTP answer only', () => {
        const http = (status?: number, error = '') => new AxiosError('x', undefined, undefined, undefined, status ? ({ status, data: { error } } as never) : undefined)
        expect(checkoutFailReason(http())).toBe('network')
        expect(checkoutFailReason(http(400, 'invalid promo code'))).toBe('promo')
        expect(checkoutFailReason(http(401))).toBe('auth')
        expect(checkoutFailReason(http(503))).toBe('gateway')
        expect(checkoutFailReason(http(500))).toBe('server')
        expect(checkoutFailReason(http(404))).toBe('plan')
        expect(checkoutFailReason(new Error('x'))).toBe('other')
        const u = withUmami()
        trackCheckoutFailed(http(503))
        expect(u.track).toHaveBeenCalledWith('checkout_failed', { reason: 'gateway' })
    })

    it('counts an offer search by bucket of results, never by its text', () => {
        expect(['0', '1', '5', '6', '40'].map((n) => searchBucket(Number(n)))).toEqual(['0', '1-5', '1-5', '6+', '6+'])
        const u = withUmami()
        trackOfferSearch(0, '/jobs')
        expect(u.track).toHaveBeenCalledWith('offer_search', { page: '/jobs', results: '0' })
    })
})
