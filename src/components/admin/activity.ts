import axios from 'axios'
import type { ActiveSubscriber } from '@/types/plan'
import type { ActivityDay, ActivityEventItem, ActivityRow } from '@/types/user'

const DAY_MS = 24 * 60 * 60 * 1000

// isMissingRoute: account-api answered 404 or 501, so it does not have the route yet.
export const isMissingRoute = (error: unknown) => axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 501)

const CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Tunis', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

// tunisTime is the Tunis wall clock (HH:mm:ss, Latin digits whatever the language) of an RFC3339 instant; '–' when unreadable.
export const tunisTime = (iso: string) => {
    const at = new Date(iso)
    return Number.isNaN(at.getTime()) ? '–' : CLOCK.format(at)
}

// clock gives a duration as m:ss, or h:mm:ss from an hour on.
export function clock(seconds: number) {
    const s = Math.max(0, Math.round(seconds))
    const pad = (n: number) => String(n).padStart(2, '0')
    return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`
}

export type Visit = { page: string; items: ActivityEventItem[]; seconds: number }

// groupVisits cuts a day's trail (oldest first) into page visits: a visit goes on while the events stay on the same
// page, and a page view (a route change, even to the same page) opens a new one. seconds is the time between the
// first and the last event of the visit (0 for a single event).
export function groupVisits(items: ActivityEventItem[]): Visit[] {
    const visits: Visit[] = []
    for (const e of items) {
        const last = visits[visits.length - 1]
        if (last && last.page === e.page && e.kind !== 'page') last.items.push(e)
        else visits.push({ page: e.page, items: [e], seconds: 0 })
    }
    for (const v of visits) {
        const span = (Date.parse(v.items[v.items.length - 1].at) - Date.parse(v.items[0].at)) / 1000
        v.seconds = Number.isFinite(span) ? Math.max(0, Math.round(span)) : 0
    }
    return visits
}

export type KindPill = 'page' | 'click' | 'link'
export const kindPill = (kind: string): KindPill => (kind === 'page' ? 'page' : kind === 'link' ? 'link' : 'click')

const KNOWN_LABEL = /^[a-z0-9_]{1,40}$/

// eventLabel is what the admin reads for an event: nothing for a page view, « unnamed » for 'unlabelled', a link's
// path as is, a fixed label as its readable text when `known` has one, else the label itself.
export function eventLabel(kind: string, label: string, known: (label: string) => string | undefined, unnamed: string) {
    if (kind === 'page' || !label) return ''
    if (label === 'unlabelled') return unnamed
    if (kind === 'link' || !KNOWN_LABEL.test(label)) return label
    return known(label) ?? label
}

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

export type PlanFilter = 'all' | 'free' | 'paid'

// subscribersById keys the running subscriptions by student id; when a student is listed twice the one that ends last wins.
export function subscribersById(items: ActiveSubscriber[] | undefined): Map<string, ActiveSubscriber> {
    const out = new Map<string, ActiveSubscriber>()
    for (const s of items ?? []) {
        const known = out.get(s.user_id)
        if (!known || Date.parse(s.ends_at) > Date.parse(known.ends_at)) out.set(s.user_id, s)
    }
    return out
}

// isPaid: the student has a running subscription. Free is everyone else (a free grant lays quotas over Free, it is not a plan).
export const isPaid = (id: string, subscribers: Map<string, ActiveSubscriber>) => {
    const s = subscribers.get(id)
    return !!s && !s.granted
}

// filterByPlan keeps the rows of one side (Free = not in the active subscribers); the order is untouched.
export function filterByPlan<T extends { id: string }>(rows: T[], filter: PlanFilter, subscribers: Map<string, ActiveSubscriber>): T[] {
    return filter === 'all' ? rows : rows.filter((r) => isPaid(r.id, subscribers) === (filter === 'paid'))
}

export type PlanCounts = { free: number; paid: number; never: number }

// planCounts counts the rows that are Free, the ones that are paid, and the ones that never did anything since
// activity is recorded (neverActive), whatever their plan.
export function planCounts(rows: ActivityRow[], subscribers: Map<string, ActiveSubscriber>, since = ACTIVITY_TRACKING_SINCE): PlanCounts {
    let paid = 0
    let never = 0
    for (const r of rows) {
        if (isPaid(r.id, subscribers)) paid++
        if (neverActive(r, since)) never++
    }
    return { free: rows.length - paid, paid, never }
}

// sortActivity orders the rows by one column, biggest first (the most recent first for the last activity; a student
// never active comes last). Ties keep the most recent activity first. Returns a new array.
export function sortActivity(rows: ActivityRow[], by: ActivitySort): ActivityRow[] {
    const at = (r: ActivityRow) => (r.last_active_at ? Date.parse(r.last_active_at) || 0 : 0)
    const key = (r: ActivityRow) => (by === 'last_active' ? at(r) : by === 'active_days' ? r.active_days : r.interactions)
    return [...rows].sort((a, b) => key(b) - key(a) || at(b) - at(a))
}
