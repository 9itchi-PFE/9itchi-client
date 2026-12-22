import { isAxiosError } from 'axios'

// Events sent to Umami (no cookies). The script is on the page only when the server has UMAMI_WEBSITE_ID (root
// layout); without it track does nothing. Never put a name, an email, CV text, a message or a search in an event:
// enums and the page path (ids folded) only. The one identifier allowed is the pseudonymous tracking_id account-api
// gives a student (keyed HMAC of the user id, 16 hex characters): it goes to identify as the session's distinct id,
// never into an event, and never the raw id, an email or a name. The automatic click events (link_click, button_click,
// ui_click for tabs, menus, switches, summaries) carry a link's target path (no query, no fragment; an external link
// only its host) and a label that is never a person's text: a data-track-label, or the element's own text only when
// it is exactly one of the app's fixed interface strings (see labelOf), else 'unlabelled'. On pages where people's
// text shows (see pageMode) only an element that declares data-track-label is counted, and inside data-track-ignore
// nothing is.
// Sessions are segmented by role, plan name and language (identify). Nothing is counted for an admin.
// TRACK_EVENTS is the whole list: a data-track="<event>" attribute outside it fires nothing. Data is enums and the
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
    'cv_import_failed',
    'cv_export',
    'template_change',
    'letter_generate',
    'gmail_connect',
    'pricing_view',
    'plan_select',
    'promo_apply',
    'language_change',
    'alert_subscribe',
    'streak_open',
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
    'ui_click',
    'page_time',
] as const
export type TrackEvent = (typeof TRACK_EVENTS)[number]

export const isTrackEvent = (name: string): name is TrackEvent => (TRACK_EVENTS as readonly string[]).includes(name)

type Data = Record<string, string | number>
type Umami = { track: (event: string, data?: Data) => void; identify?: (idOrData: string | Data, data?: Data) => void }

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

// trackingId is the pseudonymous id of the account (account-api, 16 hex characters); absent from an old account-api.
export type Identity = { role: 'candidate' | 'admin'; plan: string; lang: string; trackingId?: string }
let identified = ''
let waiting: Identity | null = null

const TRACKING_ID = /^[0-9a-f]{16}$/

// identityFor decides what to tell Umami from the session: null = signed out; undefined = not yet (a student waits for
// the plan and for /users/me to answer, or fail, so one is not identified without the tracking_id first).
export function identityFor(s: { role?: string; plan?: string; lang: string; meSettled: boolean; trackingId?: string }): Identity | null | undefined {
    if (!s.role) return null
    if (s.role === 'admin') return { role: 'admin', plan: 'admin', lang: s.lang }
    if (s.role !== 'candidate' || !s.plan || !s.meSettled) return undefined
    return { role: 'candidate', plan: s.plan, lang: s.lang, ...(s.trackingId ? { trackingId: s.trackingId } : {}) }
}

// identify tells Umami who is looking: role, plan name and language, plus the pseudonymous tracking_id as the
// session's distinct id (Umami v2.13+ identify(id, data)); never an email, a name or the raw id. null = signed out.
// An admin is not identified: it is just not counted. Asked again with the same values it does nothing; asked
// before the script has loaded it waits for flushIdentity.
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
        const { trackingId, ...traits } = waiting
        if (trackingId && TRACKING_ID.test(trackingId)) umami.identify(trackingId, traits)
        else umami.identify(traits)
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

// pageMode says how much of a page's clicks are counted: 'off' for the admin pages (nothing), 'labelled' where
// people's own text shows (CV editor and templates, preferences, apply, email compose, support chat, profile
// settings: only an element that declares data-track-label, a fixed string, is counted, never its text), 'free'
// elsewhere (see labelOf for what a label can be).
export type PageMode = 'off' | 'labelled' | 'free'
const LABELLED_PAGES = /^\/support(\/|$)|^\/resumes\/:id|^\/resumes\/templates|^\/preferences|^\/jobs\/:id\/apply|^\/emails\/compose|^\/settings$/
export const pageMode = (page: string): PageMode => (isAdminPath(page) ? 'off' : LABELLED_PAGES.test(page) ? 'labelled' : 'free')
export const isIgnoredPage = (page: string) => pageMode(page) !== 'free'

export type UiKind = 'tab' | 'menu' | 'toggle' | 'summary' | 'other'

const CLICKABLE =
    'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="switch"], [role="checkbox"], summary, label, [data-track-label]'
const MENU_ROLES = ['menuitem', 'menuitemcheckbox', 'menuitemradio']

// clickKind names a clickable element: 'link' and 'button' are plain ones (link_click, button_click); the others are
// ui_click kinds; null = not a control (a label without a checkbox or radio in it).
export function clickKind(el: Element): UiKind | 'link' | 'button' | null {
    const role = el.getAttribute('role') ?? ''
    if (role === 'tab') return 'tab'
    if (MENU_ROLES.includes(role)) return 'menu'
    if (role === 'switch' || role === 'checkbox') return 'toggle'
    const tag = el.tagName.toLowerCase()
    if (tag === 'summary') return 'summary'
    if (tag === 'label') return el.querySelector('input[type="checkbox"], input[type="radio"]') ? 'toggle' : null
    const popup = el.getAttribute('aria-haspopup')
    if (popup && popup !== 'false') return 'menu'
    if (tag === 'a') return 'link'
    if (tag === 'button' || role === 'button') return 'button'
    return 'other'
}

export const UNLABELLED = 'unlabelled'
const normalizeText = (s: string) => s.replace(/\s+/g, ' ').trim()

// The app's own fixed texts in the current language (every message without a placeholder), set by Analytics. A text
// that carries a name, a company, a place or a CV line is never one of them.
let uiStrings: ReadonlySet<string> = new Set()
export const setUiStrings = (set: ReadonlySet<string>) => {
    uiStrings = set
}

// buildUiStrings flattens next-intl messages into the set of normalized strings that have no ICU placeholder ({...}).
export function buildUiStrings(messages: unknown): Set<string> {
    const out = new Set<string>()
    const walk = (node: unknown) => {
        if (typeof node === 'string') {
            if (node.includes('{')) return
            const s = normalizeText(node)
            if (s) out.add(s)
        } else if (node && typeof node === 'object') {
            for (const v of Object.values(node)) walk(v)
        }
    }
    walk(messages)
    return out
}

const PRIVATE = '[data-track-ignore], [data-track-private]'

// labelOf is the label of a clicked element, never anything a person wrote: its data-track-label (a fixed string
// the code declares), else its aria-label or its visible text but only when it is EXACTLY one of the app's own texts
// (uiStrings), else 'unlabelled'. An element that holds a data-track-ignore / data-track-private subtree (the chat,
// a CV preview) never has its text read. At most 40 characters. declaredOnly gives '' without a data-track-label.
export function labelOf(el: HTMLElement, declaredOnly = false) {
    const own = el.dataset.trackLabel
    if (own) return own.slice(0, 40)
    if (declaredOnly) return ''
    if (el.querySelector(PRIVATE)) return UNLABELLED
    for (const candidate of [el.getAttribute('aria-label'), el.textContent]) {
        const s = normalizeText(candidate ?? '')
        if (s && uiStrings.has(s)) return s.slice(0, 40)
    }
    return UNLABELLED
}

function linkTarget(a: Element, origin: string) {
    let url: URL
    try {
        url = new URL(a.getAttribute('href') ?? '', origin || 'http://x')
    } catch {
        return null
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    const external = !!origin && url.origin !== origin
    return { to: external ? url.hostname : pagePath(url.pathname), external }
}

const AUTO_CAP = 200
const DEDUPE_MS = 300
const recent = new Map<string, number>()
let autoSent = 0

// trackAuto sends an automatic event (click, page time) unless the same one went less than 300 ms ago (a label and
// its checkbox, a double click) or 200 automatic events already went in this page load (Umami's plan has a monthly limit).
export function trackAuto(event: TrackEvent, data: Data, now = Date.now()) {
    const key = `${event}|${JSON.stringify(data)}`
    const last = recent.get(key)
    if (last !== undefined && now - last < DEDUPE_MS) return
    if (recent.size > 100) for (const [k, t] of recent) if (now - t >= DEDUPE_MS) recent.delete(k)
    recent.set(key, now)
    recordAuto(event, data, now)
    if (autoSent >= AUTO_CAP) return
    autoSent++
    track(event, data)
}

// The student's own click trail (first party, sent with the activity ping): the same events, with the same
// privacy-filtered label as Umami, recorded here and nowhere else so the two never diverge. Nothing is recorded
// until ActivityPing sets a sink (signed-in student), nor for an ignored (admin) page.
export type ActivityKind = 'page' | 'click' | 'tab' | 'menu' | 'toggle' | 'summary' | 'button' | 'link' | 'other'
export type ActivityEvent = { at: number; page: string; kind: ActivityKind; label?: string }
let activitySink: ((e: ActivityEvent) => void) | null = null
export const setActivitySink = (sink: ((e: ActivityEvent) => void) | null) => {
    activitySink = sink
}

const UI_KINDS: readonly string[] = ['tab', 'menu', 'toggle', 'summary', 'other']

function recordAuto(event: TrackEvent, data: Data, at: number) {
    if (!activitySink || typeof data.page !== 'string' || pageMode(data.page) === 'off') return
    const page = data.page.slice(0, 120)
    const label = String(event === 'link_click' ? (data.to ?? '') : (data.label ?? '')).slice(0, 40)
    if (event === 'link_click') activitySink({ at, page, kind: 'link', label })
    else if (event === 'button_click') activitySink({ at, page, kind: 'button', label })
    else if (event === 'ui_click') activitySink({ at, page, kind: UI_KINDS.includes(String(data.kind)) ? (data.kind as ActivityKind) : 'other', label })
}

// recordPageView notes a route change in the click trail (the page only, never a label).
export function recordPageView(page: string, at = Date.now()) {
    const folded = pagePath(page).slice(0, 120)
    if (!activitySink || pageMode(folded) === 'off') return
    activitySink({ at, page: folded, kind: 'page' })
}

export function resetAutoEvents() {
    recent.clear()
    autoSent = 0
}

// autoClick counts a click on a link (link_click: where it goes), a button (button_click: its label) or another
// control (ui_click: kind tab, menu, toggle, summary or other, its label and, for a link, where it goes), unless an
// element on the way up says data-track-ignore, the page is 'off' (pageMode), the click is on a field or an option of
// a list, or the element has its own data-track (the declared event wins). On a 'labelled' page, and for a
// dropdown list trigger, only an element with a data-track-label counts; elsewhere the label comes from labelOf.
export function autoClick(target: Element | null, page: string, origin = globalThis.location?.origin ?? '', now = Date.now()) {
    const mode = pageMode(page)
    if (!target || mode === 'off' || target.closest('[data-track]') || target.closest('[data-track-ignore]') || target.closest('input, textarea, select, [role="option"], [role="combobox"]')) return
    const el = target.closest<HTMLElement>(CLICKABLE)
    if (!el) return
    const kind = clickKind(el)
    if (!kind) return
    const declaredOnly = mode === 'labelled' || el.getAttribute('aria-haspopup') === 'listbox'
    const label = labelOf(el, declaredOnly)
    const link = kind === 'link' || el.tagName.toLowerCase() === 'a' ? linkTarget(el, origin) : null
    if (kind === 'link') {
        if (!link || (declaredOnly && !label)) return
        trackAuto('link_click', { page, to: link.to, external: link.external ? 1 : 0, ...(label && el.dataset.trackLabel ? { label } : {}) }, now)
        return
    }
    if (!label) return
    if (kind === 'button') trackAuto('button_click', { page, label }, now)
    else trackAuto('ui_click', { page, kind, label, ...(link ? { to: link.to } : {}) }, now)
}

// timeBucket groups a time on a page: 5, 15, 30, 60, 120 or 300+ seconds (the largest step reached); under 5 s nothing.
export function timeBucket(seconds: number) {
    if (!(seconds >= 5)) return undefined
    for (const step of [120, 60, 30, 15, 5]) if (seconds >= step) return seconds >= 300 ? '300+' : String(step)
    return undefined
}

export function trackPageTime(page: string, seconds: number, now = Date.now()) {
    const bucket = timeBucket(seconds)
    if (!bucket || pageMode(page) === 'off') return
    trackAuto('page_time', { page, seconds_bucket: bucket }, now)
}

// pageTimer measures the time spent on a route while the tab is visible and reports it (report(page, seconds)) when
// the route changes (enter), when the tab goes hidden (hide) and on pagehide (hide). Under 5 s is kept and added to
// the next stretch of the same page instead of being reported.
export function pageTimer(report: (page: string, seconds: number) => void, now: () => number = Date.now) {
    let page: string | null = null
    let since: number | null = null
    let acc = 0
    const settle = () => {
        if (since !== null) {
            const t = now()
            acc += t - since
            since = t
        }
    }
    const flush = () => {
        const seconds = Math.floor(acc / 1000)
        if (page && seconds >= 5) {
            report(page, seconds)
            acc = 0
        }
    }
    return {
        enter(next: string, visible = true) {
            settle()
            flush()
            page = next
            acc = 0
            since = visible ? now() : null
        },
        hide() {
            settle()
            since = null
            flush()
        },
        show() {
            if (page && since === null) since = now()
        },
    }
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

// isNew: account-api put `is_new=1` in the OAuth way back, i.e. this very login created the account; that adds
// signup_done. Without the flag (existing account, or an account-api that does not send it) only signin_done fires.
export function trackSigninDone(provider?: string, isNew = false) {
    let from = provider
    try {
        from ??= sessionStorage.getItem(PROVIDER_KEY) ?? undefined
        sessionStorage.removeItem(PROVIDER_KEY)
    } catch {
        // See trackAuthStart.
    }
    track('signin_done', { provider: from ?? 'oauth' })
    if (isNew) track('signup_done', { provider: from ?? 'oauth' })
}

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
