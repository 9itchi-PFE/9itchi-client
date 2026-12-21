import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import { safeCallback } from './landing'

// A Google or Microsoft sign-in leaves the site and comes back to /auth/callback with nothing but tokens, so the
// page a student was going to is kept for the tab (sessionStorage) while the round trip lasts.
const RETURN_KEY = 'auth_return'
const RETURN_TTL_MS = 30 * 60 * 1000

// rememberReturn keeps a same-site path to open after the sign-in; null (or anything else) forgets the previous one.
export function rememberReturn(path: string | null | undefined, now = Date.now()) {
    try {
        const safe = safeCallback(path ?? null)
        if (safe) sessionStorage.setItem(RETURN_KEY, JSON.stringify({ path: safe, at: now }))
        else sessionStorage.removeItem(RETURN_KEY)
    } catch {
        // Without storage the student lands on the default page.
    }
}

// takeReturn gives the kept path back once, if it is recent enough.
export function takeReturn(now = Date.now()): string | null {
    try {
        const raw = sessionStorage.getItem(RETURN_KEY)
        sessionStorage.removeItem(RETURN_KEY)
        if (!raw) return null
        const kept = JSON.parse(raw) as { path?: string; at?: number }
        if (typeof kept.at !== 'number' || now - kept.at > RETURN_TTL_MS) return null
        return safeCallback(kept.path ?? null)
    } catch {
        return null
    }
}

// returnFromAddress reads the callbackUrl of the sign-in page's own address (/auth/signin?callbackUrl=/jobs/<id>).
export const returnFromAddress = (search: string) => new URLSearchParams(search).get(REDIRECT_URL_KEY)
