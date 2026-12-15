import { describe, expect, it } from 'vitest'
import { clock, dueHeartbeat, HEARTBEAT_SECONDS, resumeAt, remainingCount, seenCount } from '@/components/tutorials/progress'

describe('tutorial progress', () => {
    it('writes a duration as minutes and seconds', () => {
        expect(clock(0)).toBe('0:00')
        expect(clock(35.6)).toBe('0:36')
        expect(clock(125)).toBe('2:05')
        expect(clock(NaN)).toBe('0:00')
        expect(clock(-3)).toBe('0:00')
    })

    it('reports again only once enough of the video went by, in either direction', () => {
        expect(dueHeartbeat(HEARTBEAT_SECONDS - 1, 0)).toBe(false)
        expect(dueHeartbeat(HEARTBEAT_SECONDS, 0)).toBe(true)
        expect(dueHeartbeat(5, 30)).toBe(true)
    })

    it('resumes where the student stopped, except at the very start or end', () => {
        expect(resumeAt(18, 36)).toBe(18)
        expect(resumeAt(2, 36)).toBe(0)
        expect(resumeAt(33, 36)).toBe(0)
        expect(resumeAt(36, 36)).toBe(0)
    })

    it('counts the watched videos', () => {
        expect(remainingCount([{ completed: true }, { completed: false }, { completed: false }])).toBe(2)
        expect(remainingCount([])).toBe(0)
        expect(seenCount([])).toBe(0)
        expect(seenCount([{ completed: true }, { completed: false }, { completed: true }])).toBe(2)
    })
})
