import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { TRACK_EVENTS, autoClick, beforeSend, checkoutFailReason, identify, isBot, isPublicPage, pageMode, pagePath, pageTimer, quotaReasonOf, recordPageView, resetAutoEvents, resetUiErrors, searchBucket, setActivitySink, setUiStrings, timeBucket, track, trackAuthStart, trackCheckoutFailed, trackCheckoutReturn, trackDeclared, trackOfferSearch, trackPageTime, trackQuotaHit, trackSigninDone, trackUiError, type ActivityEvent } from '@/lib/track'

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

    it('waits for the script and never sends an email, a name or the raw id', () => {
        identify({ role: 'candidate', plan: 'free', lang: 'ar' })
        const u = withUmami()
        identify({ role: 'candidate', plan: 'free', lang: 'ar' })
        expect(Object.keys(u.identify.mock.calls[0][0]).sort()).toEqual(['lang', 'plan', 'role'])
    })

    it('uses the tracking_id as the distinct id, with the traits, and only when it is 16 hex characters', () => {
        const u = withUmami()
        identify({ role: 'candidate', plan: 'free', lang: 'fr', trackingId: '0123456789abcdef' })
        identify({ role: 'candidate', plan: 'free', lang: 'fr', trackingId: '0123456789abcdef' })
        expect(u.identify.mock.calls).toEqual([['0123456789abcdef', { role: 'candidate', plan: 'free', lang: 'fr' }]])
        identify({ role: 'candidate', plan: 'free', lang: 'fr', trackingId: 'jane@doe.tn' })
        expect(u.identify.mock.calls[1]).toEqual([{ role: 'candidate', plan: 'free', lang: 'fr' }])
    })

    it('never identifies an admin, even with a tracking_id', () => {
        const u = withUmami()
        identify({ role: 'admin', plan: 'admin', lang: 'fr', trackingId: '0123456789abcdef' })
        expect(u.identify).not.toHaveBeenCalled()
    })
})

// A stand-in for a DOM element: closest answers from the selectors it is given (the control is what the click landed on).
type Control = { tag?: string; role?: string; href?: string; label?: string; aria?: string; text?: string; popup?: string; input?: boolean; private?: boolean }
const el = (o: { declared?: boolean; ignore?: boolean; field?: boolean; control?: Control }) => {
    const c = o.control
    const control = c && {
        tagName: (c.tag ?? 'div').toUpperCase(),
        dataset: { trackLabel: c.label },
        getAttribute: (n: string) => ({ href: c.href, role: c.role, 'aria-label': c.aria, 'aria-haspopup': c.popup })[n] ?? null,
        querySelector: (s: string) => ((s.includes('input') ? c.input : s.includes('data-track-private') ? c.private : false) ? {} : null),
        textContent: c.text ?? '',
    }
    const found: Record<string, unknown> = {
        '[data-track]': o.declared ? {} : null,
        '[data-track-ignore]': o.ignore ? {} : null,
        'input, textarea, select, [role="option"], [role="combobox"]': o.field ? {} : null,
    }
    return { closest: (s: string) => (s in found ? found[s] : (control ?? null)) } as unknown as Element
}
const link = (href: string, label?: string): Control => ({ tag: 'a', href, label })
const button = (c: Omit<Control, 'tag'>): Control => ({ tag: 'button', ...c })

describe('autoClick', () => {
    let u: Umami
    let t = 0
    // each call is far from the previous one, so the 300 ms dedupe does not hide it
    const click = (target: Element, page: string) => autoClick(target, page, O, (t += 1000))
    beforeEach(() => {
        u = withUmami()
        resetAutoEvents()
        setUiStrings(new Set(['Save', 'Save it', 'Close', 'Applied 12', 'Billing', 'Alerts', 'How much does it cost?', 'Remote', 'Account']))
    })
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
        setUiStrings(new Set())
    })
    const O = 'https://9itchi-pfe.com'

    it('counts a link by its folded path, without query or fragment, and flags an external one', () => {
        click(el({ control: link('/offres/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f?q=secret#x', 'hero_signup') }), '/')
        click(el({ control: link('https://example.com/private/path?x=1') }), '/')
        click(el({ control: link('mailto:a@b.tn') }), '/')
        expect(u.track.mock.calls).toEqual([
            ['link_click', { page: '/', to: '/offres/:id', external: 0, label: 'hero_signup' }],
            ['link_click', { page: '/', to: 'example.com', external: 1 }],
        ])
    })

    it('labels a button by data-track-label, else by its aria-label or text when that is an interface string, else unlabelled', () => {
        click(el({ control: button({ label: 'save', aria: 'Save', text: 'Save it' }) }), '/jobs')
        click(el({ control: button({ aria: 'Close', text: 'x' }) }), '/jobs')
        click(el({ control: button({ aria: 'Save Acme Corp', text: '  Save   it ' }) }), '/jobs')
        click(el({ control: button({ text: '  A very   long label that goes on and on and on forever  ' }) }), '/jobs')
        click(el({ control: button({}) }), '/jobs')
        expect(u.track.mock.calls.map((c) => c[1].label)).toEqual(['save', 'Close', 'Save it', 'unlabelled', 'unlabelled'])
    })

    it('never reads the text of an element that holds a private subtree', () => {
        click(el({ control: button({ text: 'Save', private: true }) }), '/jobs')
        expect(u.track.mock.calls.map((c) => c[1].label)).toEqual(['unlabelled'])
    })

    it('reports a text longer than 40 characters only when it is exactly an interface string, cut to 40', () => {
        const long = 'This is one of the interface texts and it is rather long'
        setUiStrings(new Set([long]))
        click(el({ control: button({ text: long }) }), '/jobs')
        click(el({ control: button({ text: `${long} for Jane` }) }), '/jobs')
        expect(u.track.mock.calls.map((c) => c[1].label)).toEqual([long.slice(0, 40), 'unlabelled'])
    })

    it('stays silent for data-track-ignore, fields, declared events and admin pages', () => {
        click(el({ ignore: true, control: button({ text: 'Jane Doe' }) }), '/jobs')
        click(el({ field: true, control: button({ text: 'x' }) }), '/jobs')
        click(el({ declared: true, control: link('/offres') }), '/jobs')
        for (const page of ['/admin', '/admin/users/:id']) click(el({ control: button({ text: 'Save' }) }), page)
        expect(u.track).not.toHaveBeenCalled()
        click(el({ control: button({ text: 'Save' }) }), '/settings/billing')
        expect(u.track).toHaveBeenCalledTimes(1)
    })

    it('counts tabs, menu items, switches, summaries and checkbox labels as ui_click with their kind', () => {
        click(el({ control: button({ role: 'tab', text: 'Applied 12' }) }), '/applications')
        click(el({ control: { tag: 'a', role: 'menuitem', href: '/settings/billing', aria: 'Billing' } }), '/jobs')
        click(el({ control: button({ role: 'switch', aria: 'Alerts' }) }), '/settings/alerts')
        click(el({ control: { tag: 'summary', text: 'How much does it cost?' } }), '/')
        click(el({ control: { tag: 'label', text: 'Remote', input: true } }), '/jobs')
        click(el({ control: button({ popup: 'menu', aria: 'Account' }) }), '/jobs')
        click(el({ control: { label: 'card_open' } }), '/jobs')
        expect(u.track.mock.calls).toEqual([
            ['ui_click', { page: '/applications', kind: 'tab', label: 'Applied 12' }],
            ['ui_click', { page: '/jobs', kind: 'menu', label: 'Billing', to: '/settings/billing' }],
            ['ui_click', { page: '/settings/alerts', kind: 'toggle', label: 'Alerts' }],
            ['ui_click', { page: '/', kind: 'summary', label: 'How much does it cost?' }],
            ['ui_click', { page: '/jobs', kind: 'toggle', label: 'Remote' }],
            ['ui_click', { page: '/jobs', kind: 'menu', label: 'Account' }],
            ['ui_click', { page: '/jobs', kind: 'other', label: 'card_open' }],
        ])
    })

    it('counts only declared labels where people text shows, never the text', () => {
        for (const page of ['/support', '/resumes/:id', '/resumes/:id/check', '/emails/compose', '/settings']) {
            click(el({ control: button({ text: 'Jane Doe CV' }) }), page)
            click(el({ control: button({ role: 'tab', aria: 'Content' }) }), page)
            click(el({ control: link('/jobs') }), page)
        }
        expect(u.track).not.toHaveBeenCalled()
        click(el({ control: button({ role: 'tab', label: 'cv_tab_content', text: 'Contenu' }) }), '/resumes/:id')
        click(el({ control: link('/jobs', 'nav_jobs') }), '/settings')
        click(el({ control: button({ label: 'chat_send', text: 'Send' }) }), '/support')
        expect(u.track.mock.calls).toEqual([
            ['ui_click', { page: '/resumes/:id', kind: 'tab', label: 'cv_tab_content' }],
            ['link_click', { page: '/settings', to: '/jobs', external: 0, label: 'nav_jobs' }],
            ['button_click', { page: '/support', label: 'chat_send' }],
        ])
    })

    it('needs a declared label on a dropdown list trigger and ignores its options', () => {
        click(el({ control: button({ popup: 'listbox', text: 'Tunis' }) }), '/jobs')
        click(el({ field: true, control: button({ text: 'Sfax' }) }), '/jobs')
        expect(u.track).not.toHaveBeenCalled()
        click(el({ control: button({ popup: 'listbox', label: 'city_select' }) }), '/jobs')
        expect(u.track).toHaveBeenCalledWith('ui_click', { page: '/jobs', kind: 'menu', label: 'city_select' })
    })

    it('counts the same click once within 300 ms and stops after 200 automatic events', () => {
        const b = el({ control: button({ text: 'Save' }) })
        autoClick(b, '/jobs', O, 1000)
        autoClick(b, '/jobs', O, 1200)
        autoClick(b, '/jobs', O, 1400)
        expect(u.track).toHaveBeenCalledTimes(2)
        resetAutoEvents()
        u.track.mockClear()
        for (let i = 0; i < 250; i++) autoClick(el({ control: button({ label: `b${i}` }) }), '/jobs', O, 5000 + i)
        expect(u.track).toHaveBeenCalledTimes(200)
    })
})

describe('pageMode', () => {
    it('keeps admin pages off and text pages labelled-only', () => {
        expect(pageMode('/admin/users')).toBe('off')
        expect(pageMode('/support')).toBe('labelled')
        expect(pageMode('/resumes/:id/check')).toBe('labelled')
        expect(pageMode('/resumes')).toBe('free')
        expect(pageMode('/settings/billing')).toBe('free')
        expect(pageMode('/jobs/:id/apply')).toBe('labelled')
        expect(pageMode('/resumes/templates')).toBe('labelled')
        expect(pageMode('/preferences')).toBe('labelled')
        expect(pageMode('/jobs/:id')).toBe('free')
    })
})

describe('page time', () => {
    beforeEach(() => resetAutoEvents())

    it('buckets the seconds and drops under 5', () => {
        expect([4, 5, 14, 15, 29, 30, 59, 60, 119, 120, 299, 300, 3600].map(timeBucket)).toEqual([undefined, '5', '5', '15', '15', '30', '30', '60', '60', '120', '120', '300+', '300+'])
    })

    it('counts only the visible time, at a route change and when the tab goes hidden', () => {
        let now = 0
        const seen: [string, number][] = []
        const timer = pageTimer((p, s) => seen.push([p, s]), () => now)
        timer.enter('/jobs')
        now = 20_000
        timer.hide() // 20 s on /jobs
        now = 500_000 // hidden for a long time: not counted
        timer.show()
        now = 503_000
        timer.enter('/resumes') // 3 s more, under 5 s: kept
        now = 503_000 + 40_000
        timer.hide()
        expect(seen).toEqual([
            ['/jobs', 20],
            ['/resumes', 40],
        ])
    })

    it('sends page_time with the bucket, never for an admin page', () => {
        const u = withUmami()
        trackPageTime('/jobs', 31, 1)
        trackPageTime('/jobs', 2, 5000)
        trackPageTime('/admin/stats', 100, 9000)
        expect(u.track.mock.calls).toEqual([['page_time', { page: '/jobs', seconds_bucket: '30' }]])
        delete (globalThis as unknown as { umami?: unknown }).umami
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

describe('the click trail sent with the activity ping', () => {
    const O = 'https://9itchi-pfe.com'
    let u: Umami
    let trail: ActivityEvent[]
    let t = 0
    const click = (target: Element, page: string) => autoClick(target, page, O, (t += 1000))
    beforeEach(() => {
        u = withUmami()
        resetAutoEvents()
        trail = []
        setActivitySink((e) => trail.push(e))
        setUiStrings(new Set(['Save', 'Billing']))
    })
    afterEach(() => {
        delete (globalThis as unknown as { umami?: unknown }).umami
        setActivitySink(null)
        setUiStrings(new Set())
    })

    it('holds only what labelOf gave Umami: no CV text, skill, company or query ever appears', () => {
        click(el({ control: button({ text: 'Développeur Java chez Acme Corp (2021-2024)' }) }), '/resumes/:id')
        click(el({ control: button({ text: 'Spring Boot' }) }), '/resumes/:id')
        click(el({ control: button({ text: 'Spring Boot' }) }), '/preferences')
        click(el({ control: button({ text: 'Postuler chez Acme Corp', aria: 'Postuler chez Acme Corp' }) }), '/jobs')
        click(el({ control: button({ text: 'Postuler chez Acme Corp' }) }), '/jobs/:id')
        click(el({ control: link('/offres/ville/tunis?q=secret%20salary#cv') }), '/jobs')
        click(el({ control: link('https://acme-corp.example/careers/private?x=1') }), '/jobs')
        click(el({ control: button({ text: 'Save' }) }), '/jobs')
        click(el({ control: button({ label: 'pref_skill', text: 'Spring Boot' }) }), '/preferences')
        click(el({ control: { tag: 'div', role: 'tab', label: 'cv_tab_content', text: 'Parcours chez Acme' } }), '/resumes/:id')
        const sent = JSON.stringify(trail)
        for (const secret of ['Acme', 'Spring', 'Boot', 'Java', 'secret', 'salary', 'careers', '2021', 'x=1']) expect(sent).not.toContain(secret)
        expect(trail.map((e) => [e.kind, e.label])).toEqual([
            ['button', 'unlabelled'],
            ['button', 'unlabelled'],
            ['link', '/offres/ville/tunis'],
            ['link', 'acme-corp.example'],
            ['button', 'Save'],
            ['button', 'pref_skill'],
            ['tab', 'cv_tab_content'],
        ])
    })

    it('records exactly the label Umami got, once per event (300 ms dedupe) and nothing on an admin page', () => {
        const save = el({ control: button({ text: 'Save' }) })
        autoClick(save, '/jobs', O, 1000)
        autoClick(save, '/jobs', O, 1200)
        autoClick(save, '/admin/users', O, 5000)
        expect(u.track.mock.calls.map((c) => c[1].label)).toEqual(['Save'])
        expect(trail).toEqual([{ at: 1000, page: '/jobs', kind: 'button', label: 'Save' }])
    })

    it('records a page view with the folded path only, never for an admin page, and nothing without a sink', () => {
        recordPageView('/resumes/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f', 7)
        recordPageView('/admin/users', 8)
        expect(trail).toEqual([{ at: 7, page: '/resumes/:id', kind: 'page' }])
        setActivitySink(null)
        autoClick(el({ control: button({ text: 'Save' }) }), '/jobs', O, 9000)
        recordPageView('/jobs', 9)
        expect(trail).toHaveLength(1)
    })
})
