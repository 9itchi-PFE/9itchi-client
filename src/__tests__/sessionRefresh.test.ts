import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next-auth', () => ({ CredentialsSignin: class {} }))
vi.mock('next-auth/providers/credentials', () => ({ default: () => ({}) }))

import authConfig from '@/configs/auth.config'

const jwt = authConfig.callbacks.jwt as (args: { token: Record<string, unknown> }) => Promise<Record<string, unknown>>
const expired = () => ({ id: 'u1', accessToken: 'old-access', refreshToken: 'old-refresh', accessExpires: Date.now() - 1000 })

afterEach(() => vi.unstubAllGlobals())

describe('session renewal', () => {
    it('keeps the session when account-api is unreachable or failing', async () => {
        for (const reply of [() => Promise.reject(new TypeError('fetch failed')), () => Promise.resolve(new Response('', { status: 502 }))]) {
            vi.stubGlobal('fetch', vi.fn(reply))
            const out = await jwt({ token: { ...expired(), refreshToken: `r-${Math.random()}` } })
            expect(out.error).toBeUndefined()
            expect(out.accessToken).toBe('old-access')
        }
    })

    it.each([401, 403])('ends the session when account-api answers %i', async (status) => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('', { status }))))
        const out = await jwt({ token: { ...expired(), refreshToken: `r-${status}` } })
        expect(out.error).toBe('RefreshFailed')
        expect(out.accessToken).toBeUndefined()
    })

    it('stores the rotated tokens on success', async () => {
        const body = JSON.stringify({ access_token: 'new-access', refresh_token: 'new-refresh' })
        vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(body, { status: 200 }))))
        const out = await jwt({ token: { ...expired(), refreshToken: 'r-ok' } })
        expect(out).toMatchObject({ accessToken: 'new-access', refreshToken: 'new-refresh' })
    })
})
