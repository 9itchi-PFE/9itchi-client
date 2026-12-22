import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StreakFlame, { StreakPanel, StreakView } from '@/components/layouts/StudentLayout/StreakFlame'
import { streakQueryOptions } from '@/hooks/useStreak'
import { TRACK_EVENTS } from '@/lib/track'
import { flameCount, readStreak, streakHint, weekDots, weekLabel, weekProgress } from '@/lib/streak'
import type { Streak } from '@/types/streak'
import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

const state = vi.hoisted(() => ({
    role: 'candidate' as string | undefined,
    token: 'tok' as string | undefined,
    data: undefined as unknown,
    enabledArg: undefined as boolean | undefined,
}))
vi.mock('@/components/auth/AuthProvider', () => ({ useSessionContext: () => ({ user: state.role ? { role: state.role } : undefined, token: state.token }) }))
vi.mock('@/hooks/useStreak', async (orig) => ({
    ...(await orig<typeof import('@/hooks/useStreak')>()),
    useStreak: (enabled: boolean) => {
        state.enabledArg = enabled
        return { data: enabled ? state.data : undefined }
    },
}))

const week = (lit: boolean[]) => lit.map((l, i) => ({ day: `2026-12-${String(16 + i).padStart(2, '0')}`, lit: l }))
const streak = (over: Partial<Streak> = {}): Streak => ({
    current: 5,
    best: 12,
    today_lit: true,
    today_interactions: 9,
    today_pages: 3,
    lit_min_interactions: 5,
    lit_min_pages: 2,
    week: week([false, true, true, false, true, true, true]),
    week_count: 5,
    week_goal: 4,
    freeze_used: false,
    ...over,
})

const render = (node: ReactNode, locale: 'fr' | 'en' | 'ar' = 'en') =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : locale === 'en' ? en : ar} timeZone="Africa/Tunis">
            {node}
        </NextIntlClientProvider>,
    )

describe('streak helpers', () => {
    it('shows the number on the flame, 99+ above 99', () => {
        expect([0, 7, 99, 100, 800].map(flameCount)).toEqual(['0', '7', '99', '99+', '99+'])
    })

    it('caps the week progress at the goal', () => {
        expect(weekProgress({ week_count: 3, week_goal: 4 })).toBe(3)
        expect(weekProgress({ week_count: 6, week_goal: 4 })).toBe(4)
    })

    it('labels a Tunis day with its weekday whatever the viewer time zone, in the page language', () => {
        expect(weekLabel('2026-12-22', 'en')).toBe('Tue')
        expect(weekLabel('2026-12-22', 'fr')).toMatch(/^mar/)
        expect(weekLabel('2027-01-01', 'en')).toBe('Fri')
        expect(weekLabel('2026-12-22', 'ar')).toMatch(/[\u0600-\u06FF]/)
    })

    it('marks the last day of the week as today and keeps the order', () => {
        const dots = weekDots(week([true, false, false, false, false, false, true]), 'en')
        expect(dots.map((d) => d.label)).toEqual(['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'])
        expect(dots.map((d) => d.today)).toEqual([false, false, false, false, false, false, true])
        expect(dots[0].lit).toBe(true)
    })

    it('picks an encouraging line without any pressure', () => {
        expect(streakHint({ today_lit: true, current: 4 })).toBe('lit')
        expect(streakHint({ today_lit: false, current: 4 })).toBe('open')
        expect(streakHint({ today_lit: false, current: 0 })).toBe('start')
    })

    it('has its own tracking event', () => {
        expect(TRACK_EVENTS).toContain('streak_open')
    })
})

describe('streakQueryOptions', () => {
    it('only accepts the shape of a streak, anything else hides the flame', () => {
        expect(readStreak(streak())).toEqual(streak())
        expect(() => readStreak({})).toThrow()
        expect(() => readStreak(null)).toThrow()
        expect(() => readStreak('<html>')).toThrow()
    })

    it('is fresh for 60 s, refetches on focus and every 2 minutes in a visible tab', () => {
        const o = streakQueryOptions(true)
        expect(o).toMatchObject({ enabled: true, staleTime: 60_000, refetchOnWindowFocus: true, refetchInterval: 120_000, refetchIntervalInBackground: false })
    })
    it('is off for a visitor that is not a signed-in student', () => {
        expect(streakQueryOptions(false).enabled).toBe(false)
    })
})

describe('the flame in the header', () => {
    beforeEach(() => {
        state.role = 'candidate'
        state.token = 'tok'
        state.data = streak()
        state.enabledArg = undefined
    })

    it('is lit when today counts', () => {
        const html = render(<StreakFlame />)
        expect(html).toContain('data-lit="1"')
        expect(html).toContain('aria-label="Flame: 5 days in a row"')
        expect(html).toContain('aria-haspopup="dialog"')
        expect(html).toContain('aria-expanded="false"')
        expect(html).toContain('>5<')
        expect(state.enabledArg).toBe(true)
    })

    it('is muted while today is not lit yet and keeps the number', () => {
        state.data = streak({ today_lit: false, current: 3 })
        const html = render(<StreakFlame />)
        expect(html).toContain('data-lit="0"')
        expect(html).toContain('>3<')
    })

    it('says it is not lit yet at 0', () => {
        state.data = streak({ today_lit: false, current: 0 })
        expect(render(<StreakFlame />)).toContain('aria-label="Flame: not lit yet"')
    })

    it('is hidden when the service answered nothing (404, 501, error)', () => {
        state.data = undefined
        expect(render(<StreakFlame />)).toBe('')
    })

    it('is hidden, and never requested, for an admin or a signed-out visitor', () => {
        state.role = 'admin'
        expect(render(<StreakFlame />)).toBe('')
        expect(state.enabledArg).toBe(false)
        state.role = undefined
        state.token = undefined
        expect(render(<StreakFlame />)).toBe('')
        expect(state.enabledArg).toBe(false)
    })

    it('is hidden for a student without a token', () => {
        state.token = undefined
        expect(render(<StreakFlame />)).toBe('')
        expect(state.enabledArg).toBe(false)
    })

    it('renders the same view for every language', () => {
        for (const l of ['fr', 'en', 'ar'] as const) expect(render(<StreakView streak={streak()} locale={l} />, l)).toContain('data-lit="1"')
    })
})

describe('the streak popover', () => {
    it('shows the 7 days, the week goal, the best streak, the rule and an encouraging line', () => {
        const html = render(<StreakPanel streak={streak()} locale="en" />)
        expect(html).toContain('role="dialog"')
        expect(html).toContain('5 days in a row')
        expect(html.match(/data-lit="1"/g)).toHaveLength(5)
        expect(html.match(/data-lit="0"/g)).toHaveLength(2)
        expect(html.match(/data-today="1"/g)).toHaveLength(1)
        expect(html).toContain('4/4 days this week')
        expect(html).toContain('Best streak: 12 days')
        expect(html).toContain('A day counts when you open 2 pages and do 5 actions.')
        expect(html).toContain('Today counts, nice! See you tomorrow.')
        expect(html).not.toContain('forgiven')
        expect(html).toContain('Tue, today: lit')
        expect(html).toContain('Thu: lit')
        expect(html).toContain('Wed: not lit')
    })

    it('uses the thresholds sent by the server', () => {
        const html = render(<StreakPanel streak={streak({ lit_min_pages: 3, lit_min_interactions: 8 })} locale="en" />)
        expect(html).toContain('open 3 pages and do 8 actions')
    })

    it('invites gently when today is not lit, never with a loss', () => {
        const open = render(
            <StreakPanel streak={streak({ today_lit: false, week: week([false, true, true, false, true, true, false]), week_count: 4 })} locale="en" />,
        )
        expect(open).toContain('Today is still open')
        expect(open).toContain('Tue, today: not lit yet')
        const start = render(<StreakPanel streak={streak({ today_lit: false, current: 0, week: week(Array(7).fill(false)), week_count: 0 })} locale="en" />)
        expect(start).toContain('0/4 days this week')
        expect(start).toContain('Start whenever you like')
        expect(`${open}${start}`).not.toMatch(/lose|lost|break|credit|reward/i)
    })

    it('says a day was forgiven when the freeze was used', () => {
        expect(render(<StreakPanel streak={streak({ freeze_used: true })} locale="en" />)).toContain('A day off was forgiven')
    })

    it('renders in French and Arabic', () => {
        expect(render(<StreakPanel streak={streak()} locale="fr" />, 'fr')).toContain('Un jour compte quand tu ouvres 2 pages et que tu fais 5 actions.')
        expect(render(<StreakPanel streak={streak()} locale="ar" />, 'ar')).toContain('يُحتسب اليوم')
    })

    it('has a close button when it is a popover', () => {
        expect(render(<StreakPanel streak={streak()} locale="en" onClose={() => {}} />)).toContain('aria-label="Close"')
    })
})
