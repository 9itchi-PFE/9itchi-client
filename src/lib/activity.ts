import { pagePath, type ActivityEvent } from '@/lib/track'

export const ACTIVITY_INTERVAL_MS = 60_000
export const ACTIVITY_MAX = 200
// At most 100 events go in one ping (account-api's limit); the rest waits for the next one, the oldest first. More
// than EVENTS_KEPT waiting (a very long offline stretch) drops the oldest.
export const EVENTS_PER_PING = 100
export const EVENTS_KEPT = 500
const LEAVE_PINGS = 5

// canPing: only a signed-in student (candidate with a service token) is pinged, never an admin nor a signed-out visitor.
export const canPing = (role: string | undefined, token: string | undefined) => role === 'candidate' && !!token

type Timers = {
    send: (page: string, interactions: number, leaving: boolean, events: ActivityEvent[]) => void
    intervalMs?: number
    now?: () => number
}

// activityBatcher collects the student's interactions (clicks, route changes) and hands them to send as one
// (page, count, events): the first one goes at once, then at most one send per interval, only while there were
// interactions or events left over. event() buffers an item of the click trail, sent with the next ping (100 at most
// per ping, the rest in the following ones). flush (page hidden or left) sends what is pending without waiting.
export function activityBatcher({ send, intervalMs = ACTIVITY_INTERVAL_MS, now = Date.now }: Timers) {
    let pending = 0
    let page = '/'
    let lastSent = -Infinity
    let timer: ReturnType<typeof setTimeout> | undefined
    const events: ActivityEvent[] = []

    const fire = (leaving: boolean) => {
        timer = undefined
        if (pending <= 0 && events.length === 0) return
        // A ping that only carries left-over events still counts as one interaction (account-api wants 1..200).
        const n = pending > 0 ? Math.min(pending, ACTIVITY_MAX) : 1
        pending = 0
        lastSent = now()
        send(page, n, leaving, events.splice(0, EVENTS_PER_PING))
        if (events.length > 0 && !leaving) timer = setTimeout(() => fire(false), intervalMs)
    }

    return {
        note(path: string, count = 1) {
            pending += count
            page = pagePath(path).slice(0, 120)
            if (timer !== undefined) return
            const wait = Math.max(0, lastSent + intervalMs - now())
            if (wait === 0) fire(false)
            else timer = setTimeout(() => fire(false), wait)
        },
        event(e: ActivityEvent) {
            events.push(e)
            if (events.length > EVENTS_KEPT) events.splice(0, events.length - EVENTS_KEPT)
            if (timer === undefined) timer = setTimeout(() => fire(false), Math.max(0, lastSent + intervalMs - now()))
        },
        flush() {
            if (timer !== undefined) clearTimeout(timer)
            for (let i = 0; i < LEAVE_PINGS && (i === 0 || events.length > 0); i++) fire(true)
        },
        stop() {
            if (timer !== undefined) clearTimeout(timer)
            timer = undefined
            pending = 0
            events.length = 0
        },
    }
}
