import type { ActivityDay, ActivityRow } from '@/types/user'

const DAY_MS = 24 * 60 * 60 * 1000

// ACTIVITY_TRACKING_SINCE is the day activity recording went live (set it to the deploy day of account-api's
// POST /users/me/activity). A student whose last sign-in is older than that cannot have been recorded: nothing to flag.
export const ACTIVITY_TRACKING_SINCE = '2026-12-22T00:00:00Z'

const afterCutoff = (lastLogin: string, since: string) => Date.parse(lastLogin) >= Date.parse(since)

// loginWithoutActivity says a student signed in but did not really use the product: the last sign-in is more than a
// day newer than the last interaction, or there was never an interaction. A silent token renewal moves the sign-in
// date alone, so this is the case the plain « last login » hides. No sign-in at all, or a last sign-in from before
// activity was recorded: nothing to flag.
export function loginWithoutActivity(lastLogin?: string | null, lastActive?: string | null, since = ACTIVITY_TRACKING_SINCE): boolean {
    if (!lastLogin) return false
    const login = Date.parse(lastLogin)
    if (Number.isNaN(login) || !afterCutoff(lastLogin, since)) return false
    if (!lastActive) return true
    const active = Date.parse(lastActive)
    return Number.isNaN(active) ? true : login - active > DAY_MS
}

// neverActive: signed in since activity is recorded, no interaction ever reported (the rows the overview highlights).
export const neverActive = (r: Pick<ActivityRow, 'last_login_at' | 'last_active_at'>, since = ACTIVITY_TRACKING_SINCE) =>
    !!r.last_login_at && !r.last_active_at && afterCutoff(r.last_login_at, since)

// tunisDay is the Tunis calendar day (YYYY-MM-DD) of an instant: the day account-api counts activity on.
export const tunisDay = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10)

export type TimelineDay = { day: string; interactions: number; pages: number; lastPage: string; lastAt: string | null; height: number }

// timeline gives one entry per day for the last `days` days ending on `today` (a Tunis day), oldest first, zeros for
// the days account-api does not list. height is the share (0-100) of the busiest day, at least 6 for a day with clicks.
export function timeline(items: ActivityDay[], days: number, today: string): TimelineDay[] {
    const byDay = new Map(items.map((i) => [i.day, i]))
    const out = Array.from({ length: Math.max(1, days) }, (_, k) => {
        const day = shiftDay(today, k - (Math.max(1, days) - 1))
        const it = byDay.get(day)
        return { day, interactions: it?.interactions ?? 0, pages: it?.pages ?? 0, lastPage: it?.last_page ?? '', lastAt: it?.last_at ?? null, height: 0 }
    })
    const max = Math.max(0, ...out.map((d) => d.interactions))
    return out.map((d) => ({ ...d, height: d.interactions > 0 ? Math.max(6, Math.round((d.interactions / max) * 100)) : 0 }))
}

export type ActivitySort = 'last_active' | 'active_days' | 'interactions'

// sortActivity orders the rows by one column, biggest first (the most recent first for the last activity; a student
// never active comes last). Ties keep the most recent activity first. Returns a new array.
export function sortActivity(rows: ActivityRow[], by: ActivitySort): ActivityRow[] {
    const at = (r: ActivityRow) => (r.last_active_at ? Date.parse(r.last_active_at) || 0 : 0)
    const key = (r: ActivityRow) => (by === 'last_active' ? at(r) : by === 'active_days' ? r.active_days : r.interactions)
    return [...rows].sort((a, b) => key(b) - key(a) || at(b) - at(a))
}
