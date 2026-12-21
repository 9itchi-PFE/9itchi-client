import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { GoogleCta } from '@/components/public/GoogleCta'

const track = vi.hoisted(() => vi.fn())
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))
vi.mock('@/lib/track', () => ({ trackAuthStart: track }))
vi.mock('@/lib/attribution', async (original) => {
    const actual = await original<typeof import('@/lib/attribution')>()
    return { ...actual, withFirstTouch: (url: string) => actual.withFirstTouch(url, { referrer: 'google.com', utm_source: 'wa', landing: '/offres/42' }) }
})

describe('the Google button of the public pages', () => {
    it('carries the first touch to account-api when clicked, and counts the sign-up start', () => {
        const link = GoogleCta({ to: '/jobs/42', source: 'offer' }) as ReactElement<{ href: string; onClick: (e: unknown) => void }>
        const target = { href: link.props.href }
        link.props.onClick({ currentTarget: target })
        const url = new URL(target.href, 'http://x')
        expect(url.pathname).toBe('/auth/google')
        expect(url.searchParams.get('ref')).toBe('google.com')
        expect(url.searchParams.get('utm_source')).toBe('wa')
        expect(url.searchParams.get('landing')).toBe('/offres/42')
        expect(track).toHaveBeenCalledWith('signup', 'google')
    })
})
