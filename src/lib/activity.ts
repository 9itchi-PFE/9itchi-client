import { pagePath } from '@/lib/track'

export const ACTIVITY_INTERVAL_MS = 60_000
export const ACTIVITY_MAX = 200

// canPing: only a signed-in student (candidate with a service token) is pinged, never an admin nor a signed-out visitor.
export const canPing = (role: string | undefined, token: string | undefined) => role === 'candidate' && !!token

type Timers = {
    send: (page: string, interactions: number, leaving: boolean) => void
    intervalMs?: number
    now?: () => number
}

// activityBatcher collects the student's interactions (clicks, route changes) and hands them to send as one
// (page, count): the first one goes at once, then at most one send per interval, only while there were interactions.
// flush (page hidden or left) sends what is pending without waiting.
export function activityBatcher({ send, intervalMs = ACTIVITY_INTERVAL_MS, now = Date.now }: Timers) {
    let pending = 0
    let page = '/'
    let lastSent = -Infinity
    let timer: ReturnType<typeof setTimeout> | undefined

    const fire = (leaving: boolean) => {
        timer = undefined
        if (pending <= 0) return
        const n = Math.min(pending, ACTIVITY_MAX)
        pending = 0
        lastSent = now()
        send(page, n, leaving)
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
        flush() {
            if (timer !== undefined) clearTimeout(timer)
            fire(true)
        },
        stop() {
            if (timer !== undefined) clearTimeout(timer)
            timer = undefined
            pending = 0
        },
    }
}
