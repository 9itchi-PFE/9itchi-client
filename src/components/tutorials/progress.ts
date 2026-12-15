// How often a playing video reports where it is: play and pause alone miss the student who closes the tab.
export const HEARTBEAT_SECONDS = 10

export const clock = (seconds: number) => {
    const s = Math.max(0, Math.round(seconds || 0))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// dueHeartbeat: enough of the video went by since the last report (a jump backwards counts too).
export const dueHeartbeat = (current: number, lastSent: number) => Math.abs(current - lastSent) >= HEARTBEAT_SECONDS

// resumeAt starts where the student stopped, except at the very start or end of the video.
export const resumeAt = (position: number, duration: number) => (position > 3 && position < duration - 5 ? position : 0)

export const remainingCount = (items: { completed: boolean }[]) => items.filter((t) => !t.completed).length
export const seenCount = (items: { completed: boolean }[]) => items.filter((t) => t.completed).length
