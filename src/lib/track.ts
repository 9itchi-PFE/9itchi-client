import { isAxiosError } from 'axios'

// Events sent to Umami (no cookies, no personal data). The script is on the page only when the server has
// UMAMI_WEBSITE_ID (root layout); without it track does nothing. Never put a name, an email, CV text or a search
// in an event: ids, enums and the page path (ids folded) only. The two automatic click events carry a link's target
// path (no query, no fragment; an external link only its host) and a button's own label (at most 40 characters);
// they are off on pages where people's text shows (see IGNORED_PAGES) and inside data-track-ignore. Sessions are
// segmented by role, plan name and language only (identify). Nothing is counted for an admin.
// TRACK_EVENTS is the whole list: a data-track="<event>" attribute outside it fires nothing. Data is ids, enums and the
// page path only (see Analytics for data-track-* attributes).
export const TRACK_EVENTS = [
    'signup_cta',
    'signup_done',
    'preferences_saved',
    'application_sent',
    'paywall_open',
    'checkout_start',
    'checkout_return',
    'offer_view',
    'offer_filter',
    'offer_save',
    'offer_apply_click',
    'book_open',
    'cv_import_start',
    'cv_import_done',
    'cv_import_handoff',
    'cv_export',
    'template_change',
    'letter_generate',
    'gmail_connect',
    'pricing_view',
    'plan_select',
    'promo_apply',
    'language_change',
    'alert_subscribe',
    'ui_error',
    'cta_click',
    'link_click',
    'button_click',
    'signin_start',
    'signin_done',
    'signup_start',
    'scroll_depth',
    'support_open',
    'quota_hit',
    'checkout_failed',
    'offer_search',
] as const
export type TrackEvent = (typeof TRACK_EVENTS)[number]

export const isTrackEvent = (name: string): name is TrackEvent => (TRACK_EVENTS as readonly string[]).includes(name)

type Data = Record<string, string | number>
type Umami = { track: (event: string, data?: Data) => void; identify?: (data: Data) => void }

// adminSession is true while an admin is signed in: nothing of an admin's browsing is counted.
let adminSession = false

const isAdminPath = (path: string) => /^\/admin(\/|$)/.test(path)

export function track(event: TrackEvent, data?: Data) {
    if (adminSession) return
    try {
        ;(globalThis as { umami?: Umami }).umami?.track(event, data)
    } catch {
        // Analytics never breaks a page.
    }
}

// trackDeclared counts a click on an element carrying data-track="<event>" (or inside one), when the event is in
// TRACK_EVENTS: data = the page and the data-track-* attributes (data-track-plan="x" is {plan: 'x'}).
export function trackDeclared(target: Element | null, page: string) {
    const el = target?.closest<HTMLElement>('[data-track]')
    const event = el?.dataset.track
    if (!el || !event || !isTrackEvent(event)) return
    const extra: Record<string, string> = {}
    for (const [k, v] of Object.entries(el.dataset)) {
        if (k.startsWith('track') && k !== 'trackIgnore' && k.length > 5 && v !== undefined) extra[k[5].toLowerCase() + k.slice(6)] = v
    }
    track(event, { page, ...extra })
}

export type Identity = { role: 'candidate' | 'admin'; plan: string; lang: string }
let identified = ''
let waiting: Identity | null = null

// identify tells Umami what kind of visitor this is (role, plan name, language: never an email, a name or an id) so
// the board can be filtered by it. null = signed out. An admin is not identified: it is just not counted. Asked again
// with the same traits it does nothing; asked before the script has loaded it waits for flushIdentity.
export function identify(who: Identity | null) {
    adminSession = who?.role === 'admin'
    waiting = who && !adminSession ? who : null
    if (!waiting) identified = ''
    flushIdentity()
}

export function flushIdentity() {
    if (!waiting) return
    const key = JSON.stringify(waiting)
    if (key === identified) return
    try {
        const umami = (globalThis as { umami?: Umami }).umami
        if (!umami?.identify) return
        umami.identify({ ...waiting })
        identified = key
    } catch {
        // Analytics never breaks a page.
    }
}

const BOT_UA =
    /\bbots?\b|crawl|spider|slurp|headless|phantomjs|puppeteer|playwright|lighthouse|pagespeed|gtmetrix|googlebot|bingbot|yandex|baiduspider|duckduckbot|applebot|ahrefs|semrush|mj12bot|petalbot|bytespider|gptbot|claudebot|facebookexternalhit|python-requests|go-http-client|curl\/|wget\//i

// isBot is true for an automated browser (navigator.webdriver) and for the usual crawler and headless user agents.
export function isBot(ua = globalThis.navigator?.userAgent ?? '', webdriver = globalThis.navigator?.webdriver ?? false) {
    return webdriver === true || BOT_UA.test(ua)
}

// beforeSend is the Umami script's data-before-send hook: it drops everything for an admin, for a bot and for /admin
// pages, and folds ids out of the page path so every offer is one page.
export function beforeSend(_type: string, payload: { url?: string }) {
    if (adminSession || isBot()) return false
    if (typeof payload?.url !== 'string') return payload
    let path = payload.url
    try {
        path = new URL(payload.url, 'http://x').pathname
    } catch {
        // Keep the raw value.
    }
    if (isAdminPath(path)) return false
    return { ...payload, url: pagePath(payload.url) }
}

// Pages where people's own text shows (CVs, messages, profile): no automatic click event there.
const IGNORED_PAGES = /^\/(admin|support)(\/|$)|^\/resumes\/:id|^\/emails\/compose|^\/settings$/
export const isIgnoredPage = (page: string) => IGNORED_PAGES.test(page)

// autoClick counts every click on a link (link_click: where it goes) or a button (button_click: its label), unless an
// element on the way up says data-track-ignore, the page is in IGNORED_PAGES, the click is on a field, or the element
// has its own data-track (the declared event wins).
export function autoClick(target: Element | null, page: string, origin = globalThis.location?.origin ?? '') {
    if (!target || isIgnoredPage(page) || target.closest('[data-track]') || target.closest('[data-track-ignore]') || target.closest('input, textarea, select')) return
    const a = target.closest<HTMLElement>('a[href]')
    if (a) {
        let url: URL
        try {
            url = new URL(a.getAttribute('href') ?? '', origin || 'http://x')
        } catch {
            return
        }
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return
        const external = !!origin && url.origin !== origin
        const label = a.dataset.trackLabel
        track('link_click', { page, to: external ? url.hostname : pagePath(url.pathname), external: external ? 1 : 0, ...(label ? { label } : {}) })
        return
    }
    const b = target.closest<HTMLElement>('button, [role="button"]')
    if (!b) return
    const label = (b.dataset.trackLabel || b.getAttribute('aria-label') || (b.textContent ?? '').replace(/\s+/g, ' ').trim()).slice(0, 40)
    if (label) track('button_click', { page, label })
}

const errorsSeen = new Map<string, number>()
let errorsSent = 0

// trackUiError counts a failure the student met: where (route, ids folded) and a code (HTTP status, 'network' or 'js'),
// never a message or a body. The same (where, code) counts once per 30 s, 20 at most per page load.
export function trackUiError(code: string | number, service?: string, now = Date.now(), path = globalThis.location?.pathname ?? '/') {
    const where = pagePath(path)
    const key = `${where}|${code}`
    const last = errorsSeen.get(key)
    if ((last !== undefined && now - last < 30_000) || errorsSent >= 20) return
    errorsSeen.set(key, now)
    errorsSent++
    track('ui_error', { where, code, ...(service ? { service } : {}) })
}

export function resetUiErrors() {
    errorsSeen.clear()
    errorsSent = 0
}

// Sign-in funnel. The provider of a Google or Microsoft round trip is kept for the tab so the way back can name it.
const PROVIDER_KEY = 'auth_provider'

export function trackAuthStart(flow: 'signin' | 'signup', provider: 'password' | 'google' | 'microsoft' | 'linkedin') {
    track(`${flow}_start`, { provider })
    try {
        sessionStorage.setItem(PROVIDER_KEY, provider)
    } catch {
        // Without storage the way back says 'oauth'.
    }
}

// firstTime: the way back of Google, Microsoft or LinkedIn has no flag for a new account (account-api only sends the
// tokens), so the caller passes what it can know: the student has no CV yet. That also counts a returning student who
// never imported one, but only once per browser, and `inferred` says so.
export function trackSigninDone(provider?: string, firstTime = false) {
    let from = provider
    let seen = false
    try {
        from ??= sessionStorage.getItem(PROVIDER_KEY) ?? undefined
        sessionStorage.removeItem(PROVIDER_KEY)
        if (firstTime) {
            seen = localStorage.getItem(SIGNUP_KEY) === '1'
            localStorage.setItem(SIGNUP_KEY, '1')
        }
    } catch {
        // See trackAuthStart.
    }
    track('signin_done', { provider: from ?? 'oauth' })
    if (firstTime && !seen) track('signup_done', { provider: from ?? 'oauth', inferred: 1 })
}

const SIGNUP_KEY = 'signup_done_oauth'

// The limit that stopped the student: the section of the plan (useLock key) or a 402 of that thing.
export const QUOTA_REASONS = ['books', 'cv_export', 'apply', 'ai', 'outreach', 'alerts'] as const
export type QuotaReason = (typeof QUOTA_REASONS)[number]

const LOCK_REASON: Record<string, QuotaReason> = {
    app_books: 'books',
    app_resumes: 'cv_export',
    app_applications: 'apply',
    app_outreach: 'outreach',
    app_alerts: 'alerts',
}

// quotaReasonOf names the reason of a lock from its keys (the first one that is known; ai_* limits are 'ai').
export function quotaReasonOf(keys: readonly string[]): QuotaReason | undefined {
    for (const k of keys) {
        const r = LOCK_REASON[k] ?? (k.startsWith('ai_') ? 'ai' : undefined)
        if (r) return r
    }
}

// trackQuotaHit counts a student stopped by the plan: a locked action (lock guard) or a 402 of a service.
export function trackQuotaHit(reason: QuotaReason, page = pagePath(globalThis.location?.pathname ?? '/')) {
    track('quota_hit', { reason, page })
}

// checkoutFailReason says why starting a checkout failed, from the HTTP answer only (never its text).
export function checkoutFailReason(e: unknown): 'network' | 'promo' | 'auth' | 'gateway' | 'server' | 'plan' | 'other' {
    if (!isAxiosError(e)) return 'other'
    const status = e.response?.status
    if (!status) return 'network'
    if (status === 400 && /promo/i.test(String((e.response?.data as { error?: string } | undefined)?.error ?? ''))) return 'promo'
    if (status === 401 || status === 403) return 'auth'
    if (status === 502 || status === 503 || status === 504) return 'gateway'
    if (status >= 500) return 'server'
    if (status >= 400) return 'plan'
    return 'other'
}

export function trackCheckoutFailed(e: unknown) {
    track('checkout_failed', { reason: checkoutFailReason(e) })
}

// searchBucket groups a count of results so a search is never identified: 0, 1-5 or 6+.
export const searchBucket = (total: number) => (total <= 0 ? '0' : total <= 5 ? '1-5' : '6+')

// trackOfferSearch counts the outcome of a typed search (the page, the bucket of results), never its text.
export function trackOfferSearch(total: number, page = pagePath(globalThis.location?.pathname ?? '/')) {
    track('offer_search', { page, results: searchBucket(total) })
}

export const isPublicPage = (page: string) => /^\/$|^\/(offres|comment-ca-marche)(\/|$)/.test(page)

const returned = new Set<string>()

// trackCheckoutReturn counts the return from Flouci once per payment id (a reload or a re-render does not count twice).
// status is what payments-api answered to the verification, not what the address says.
export function trackCheckoutReturn(id: string, status: 'completed' | 'failed' | 'pending') {
    const key = `checkout_return:${id}`
    if (returned.has(key)) return
    returned.add(key)
    try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, '1')
    } catch {
        // No storage: the once-per-visit guard above is all there is.
    }
    track('checkout_return', { status })
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

// pagePath names the page an event came from, ids folded so every offer counts as one page: /offres/:id.
export function pagePath(path: string) {
    return path.replace(UUID, ':id') || '/'
}
