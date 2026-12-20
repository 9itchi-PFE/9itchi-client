import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FIRST_TOUCH_KEY, captureTouch, cleanTag, getFirstTouch, referrerHost, rememberFirstTouch, withFirstTouch } from '@/lib/attribution'

const store = new Map<string, string>()

beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
    })
})
afterEach(() => vi.unstubAllGlobals())

describe('captureTouch', () => {
    it('keeps the referrer host only, the utm tags and the landing path with ids folded', () => {
        const touch = captureTouch(
            'https://9itchi-pfe.com/offres/0b0e8d6a-1d6e-4c53-9a43-6c7a1d3c2f10?utm_source=ChatGPT.com&utm_medium=Social&utm_campaign=pfe_2026&email=a@b.co#x',
            'https://chatgpt.com/c/secret-conversation?q=my+cv',
        )
        expect(touch).toEqual({ referrer: 'chatgpt.com', utm_source: 'chatgpt-com', utm_medium: 'social', utm_campaign: 'pfe_2026', landing: '/offres/:id' })
        expect(JSON.stringify(touch)).not.toMatch(/secret|a@b|my\+cv/)
    })

    it('a direct visit has only the landing page', () => {
        expect(captureTouch('https://9itchi-pfe.com/', '')).toEqual({ landing: '/' })
    })

    it('ignores our own pages and anything that is not a web address as a referrer', () => {
        expect(referrerHost('https://9itchi-pfe.com/offres', '9itchi-pfe.com')).toBeUndefined()
        expect(referrerHost('android-app://com.google.android.gm', 'x.com')).toBeUndefined()
        expect(referrerHost('not a url', 'x.com')).toBeUndefined()
        expect(referrerHost('https://WWW.Google.com.tn/search?q=pfe', 'x.com')).toBe('www.google.com.tn')
    })
})

describe('cleanTag', () => {
    it('keeps lowercase [a-z0-9_-], 32 characters at most', () => {
        expect(cleanTag(' Newsletter Nov! ')).toBe('newsletter-nov')
        expect(cleanTag('a'.repeat(40))).toBe('a'.repeat(32))
        expect(cleanTag('???')).toBeUndefined()
        expect(cleanTag(null)).toBeUndefined()
    })
})

describe('first touch is kept once', () => {
    const now = Date.UTC(2026, 11, 1)

    it('keeps the first landing and ignores the next ones', () => {
        rememberFirstTouch('https://9itchi-pfe.com/?utm_source=facebook', '', now)
        rememberFirstTouch('https://9itchi-pfe.com/offres', 'https://www.google.com/', now + 1000)
        expect(getFirstTouch(now + 2000)).toEqual({ utm_source: 'facebook', landing: '/' })
    })

    it('takes a new touch once the old one is 90 days old', () => {
        rememberFirstTouch('https://9itchi-pfe.com/', '', now)
        const later = now + 91 * 24 * 3600 * 1000
        expect(getFirstTouch(later)).toBeUndefined()
        rememberFirstTouch('https://9itchi-pfe.com/offres', 'https://bing.com/', later)
        expect(getFirstTouch(later)).toEqual({ referrer: 'bing.com', landing: '/offres' })
    })

    it('re-checks what storage gives back', () => {
        store.set(
            FIRST_TOUCH_KEY,
            JSON.stringify({ at: now, touch: { referrer: 'x.com/<script>', utm_source: 'ok', landing: '/a?email=a@b.co', name: 'Ann' } }),
        )
        expect(getFirstTouch(now)).toEqual({ utm_source: 'ok', landing: '/a' })
        store.set(FIRST_TOUCH_KEY, 'not json')
        expect(getFirstTouch(now)).toBeUndefined()
    })

    it('never breaks a page without storage', () => {
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('blocked')
            },
        })
        expect(() => rememberFirstTouch('https://9itchi-pfe.com/', '', now)).not.toThrow()
        expect(getFirstTouch(now)).toBeUndefined()
    })
})

describe('withFirstTouch', () => {
    it('adds the touch to the sign-in address for the OAuth round trip', () => {
        const url = withFirstTouch('https://account.example/auth/google', { referrer: 'chatgpt.com', utm_source: 'chatgpt-com', landing: '/offres/:id' })
        const query = new URL(url).searchParams
        expect(query.get('ref')).toBe('chatgpt.com')
        expect(query.get('utm_source')).toBe('chatgpt-com')
        expect(query.get('landing')).toBe('/offres/:id')
    })

    it('leaves the address alone without a touch', () => {
        expect(withFirstTouch('/auth/google', undefined)).toBe('/auth/google')
        expect(withFirstTouch('/auth/google', {})).toBe('/auth/google')
    })
})
