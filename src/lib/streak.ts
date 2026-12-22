import type { Streak } from '@/types/streak'

// readStreak returns the answer when it has the shape of a streak, else throws: an odd answer (a proxy page, a
// service that is not account-api) hides the flame like an error does.
export function readStreak(data: unknown): Streak {
    const s = data as Partial<Streak> | null
    if (!s || typeof s.current !== 'number' || typeof s.best !== 'number' || !Array.isArray(s.week) || typeof s.week_goal !== 'number')
        throw new Error('not a streak')
    return s as Streak
}

// flameCount is the number on the flame: 99+ so that it always fits the header.
export const flameCount = (n: number) => (n > 99 ? '99+' : String(Math.max(0, n)))

// weekProgress is the lit days of the week against the goal, never above it (« 4/4 », not « 5/4 »).
export const weekProgress = (s: Pick<Streak, 'week_count' | 'week_goal'>) => Math.min(s.week_count, s.week_goal)

// Dot is one day of the week strip: today is the last one.
export type Dot = { day: string; lit: boolean; today: boolean; label: string }

// weekLabel is the short weekday of a Tunis calendar day (YYYY-MM-DD), in the language of the page. The date is
// read as UTC so that the viewer's time zone never moves it.
export const weekLabel = (day: string, locale: string) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))

export const weekDots = (week: Streak['week'], locale: string): Dot[] =>
    week.map((d, i) => ({ day: d.day, lit: d.lit, today: i === week.length - 1, label: weekLabel(d.day, locale) }))

// StreakHint is which encouraging line to show: no guilt, nothing about what could be lost.
export type StreakHint = 'lit' | 'open' | 'start'

export const streakHint = (s: Pick<Streak, 'today_lit' | 'current'>): StreakHint => (s.today_lit ? 'lit' : s.current > 0 ? 'open' : 'start')
