// Funnel events sent to Umami (no cookies, no personal data). The script is on the page only when the server has
// UMAMI_WEBSITE_ID (root layout); without it track does nothing. Never put a name, an email, CV text or a search
// in an event: only the step and where it happened.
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
] as const
export type TrackEvent = (typeof TRACK_EVENTS)[number]

export const isTrackEvent = (name: string): name is TrackEvent => (TRACK_EVENTS as readonly string[]).includes(name)

type Umami = { track: (event: string, data?: Record<string, string | number>) => void }

export function track(event: TrackEvent, data?: Record<string, string | number>) {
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
        if (k.startsWith('track') && k.length > 5 && v !== undefined) extra[k[5].toLowerCase() + k.slice(6)] = v
    }
    track(event, { page, ...extra })
}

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
