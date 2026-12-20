import { pagePath } from '@/lib/track'

// First touch: where a visitor first came from, kept in this browser (localStorage, first-party, nothing sent anywhere
// until the visitor signs up) and handed to account-api with the sign-up, so the team can tell which source brings
// paying students. Only the referrer's hostname, the campaign tags (utm_source, utm_medium, utm_campaign) and the
// landing page path (ids folded, no query, no fragment). Never an email, a name or an id.
export type FirstTouch = { referrer?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string; landing?: string }

export const FIRST_TOUCH_KEY = '9itchi_first_touch'
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000
const MAX_TAG = 32
const MAX_HOST = 100
const MAX_LANDING = 120

// tag keeps [a-z0-9_-]: any other run becomes a dash (utm_source=chatgpt.com reads chatgpt-com), 32 characters at most.
export function cleanTag(value: string | null | undefined): string | undefined {
    const tag = (value ?? '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, MAX_TAG)
        .replace(/-+$/g, '')
    return tag || undefined
}

// referrerHost is the hostname of an http(s) referrer from another site; nothing for no referrer, our own pages or
// anything that is not a web address. The path and the query of the referrer are never read.
export function referrerHost(referrer: string, ownHost: string): string | undefined {
    try {
        const url = new URL(referrer)
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
        const host = url.hostname.toLowerCase().replace(/\.$/, '')
        if (!host || host.length > MAX_HOST || host === ownHost.toLowerCase() || !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host)) return undefined
        return host
    } catch {
        return undefined
    }
}

// captureTouch reads the touch of a landing: the referrer, the utm tags of the query string and the page path.
export function captureTouch(href: string, referrer: string): FirstTouch {
    let url: URL
    try {
        url = new URL(href)
    } catch {
        return {}
    }
    const landing = pagePath(url.pathname)
    return compact({
        referrer: referrerHost(referrer, url.hostname),
        utm_source: cleanTag(url.searchParams.get('utm_source')),
        utm_medium: cleanTag(url.searchParams.get('utm_medium')),
        utm_campaign: cleanTag(url.searchParams.get('utm_campaign')),
        landing: landing.length <= MAX_LANDING ? landing : undefined,
    })
}

const compact = (touch: FirstTouch): FirstTouch => Object.fromEntries(Object.entries(touch).filter(([, v]) => v)) as FirstTouch

type Stored = { touch: FirstTouch; at: number }

// rememberFirstTouch keeps the touch of the first landing; a touch already kept (and not older than 90 days) stays.
export function rememberFirstTouch(href = globalThis.location?.href ?? '', referrer = globalThis.document?.referrer ?? '', now = Date.now()) {
    try {
        if (!href || readStored(now)) return
        const touch = captureTouch(href, referrer)
        if (Object.keys(touch).length) localStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify({ touch, at: now } satisfies Stored))
    } catch {
        // No storage (private mode, blocked): attribution is simply missing, nothing breaks.
    }
}

function readStored(now: number): FirstTouch | undefined {
    const raw = localStorage.getItem(FIRST_TOUCH_KEY)
    if (!raw) return undefined
    try {
        const stored = JSON.parse(raw) as Partial<Stored>
        if (typeof stored.at === 'number' && now - stored.at < MAX_AGE_MS && stored.touch && typeof stored.touch === 'object') return sanitize(stored.touch)
    } catch {
        // A damaged value is replaced by the next landing.
    }
    return undefined
}

// sanitize re-checks what comes back from storage: only the five known keys, as strings, within their limits.
function sanitize(touch: FirstTouch): FirstTouch | undefined {
    const out = compact({
        referrer:
            typeof touch.referrer === 'string' && /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(touch.referrer) && touch.referrer.length <= MAX_HOST
                ? touch.referrer
                : undefined,
        utm_source: cleanTag(touch.utm_source),
        utm_medium: cleanTag(touch.utm_medium),
        utm_campaign: cleanTag(touch.utm_campaign),
        landing:
            typeof touch.landing === 'string' && touch.landing.startsWith('/') && touch.landing.length <= MAX_LANDING
                ? pagePath(touch.landing.split(/[?#]/)[0])
                : undefined,
    })
    return Object.keys(out).length ? out : undefined
}

// getFirstTouch is the kept touch, or undefined (nothing kept, expired, no storage).
export function getFirstTouch(now = Date.now()): FirstTouch | undefined {
    try {
        return readStored(now)
    } catch {
        return undefined
    }
}

// withFirstTouch adds the touch to the query of an account-api sign-in address (the OAuth routes read ref, utm_source,
// utm_medium, utm_campaign and landing): the provider round trip then carries it in a cookie of account-api.
export function withFirstTouch(url: string, touch: FirstTouch | undefined = getFirstTouch()): string {
    if (!touch) return url
    const query = new URLSearchParams()
    if (touch.referrer) query.set('ref', touch.referrer)
    if (touch.utm_source) query.set('utm_source', touch.utm_source)
    if (touch.utm_medium) query.set('utm_medium', touch.utm_medium)
    if (touch.utm_campaign) query.set('utm_campaign', touch.utm_campaign)
    if (touch.landing) query.set('landing', touch.landing)
    const qs = query.toString()
    return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url
}
