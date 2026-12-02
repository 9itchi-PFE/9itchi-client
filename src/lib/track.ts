// Funnel events sent to Umami (no cookies, no personal data). The script is on the page only when the server has
// UMAMI_WEBSITE_ID (root layout); without it track does nothing. Never put a name, an email, CV text or a search
// in an event: only the step and where it happened.
export type TrackEvent = 'signup_cta' | 'signup_done' | 'preferences_saved' | 'application_sent' | 'paywall_open' | 'checkout_start'

type Umami = { track: (event: string, data?: Record<string, string | number>) => void }

export function track(event: TrackEvent, data?: Record<string, string | number>) {
    try {
        ;(globalThis as { umami?: Umami }).umami?.track(event, data)
    } catch {
        // Analytics never breaks a page.
    }
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

// pagePath names the page an event came from, ids folded so every offer counts as one page: /offres/:id.
export function pagePath(path: string) {
    return path.replace(UUID, ':id') || '/'
}
