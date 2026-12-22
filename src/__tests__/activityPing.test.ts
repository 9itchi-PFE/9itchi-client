import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACTIVITY_INTERVAL_MS, EVENTS_KEPT, activityBatcher } from '@/lib/activity'

describe('activityBatcher', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.setSystemTime(1_000_000)
    })
    afterEach(() => vi.useRealTimers())

    it('sends the first interaction at once, then batches everything into one ping per minute', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        b.note('/jobs')
        expect(send).toHaveBeenLastCalledWith('/jobs', 1, false, [])
        b.note('/jobs')
        b.note('/resumes/381c50d7-1b2e-4c3d-9e8f-0a1b2c3d4e5f')
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS - 1)
        expect(send).toHaveBeenCalledTimes(1)
        vi.advanceTimersByTime(1)
        expect(send).toHaveBeenCalledTimes(2)
        expect(send).toHaveBeenLastCalledWith('/resumes/:id', 2, false, [])
    })

    it('sends nothing without interactions and caps a batch at 200', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        vi.advanceTimersByTime(5 * ACTIVITY_INTERVAL_MS)
        expect(send).not.toHaveBeenCalled()
        b.note('/jobs')
        b.note('/jobs', 500)
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send).toHaveBeenLastCalledWith('/jobs', 200, false, [])
    })

    it('flushes what is pending on leave, flagged as leaving, and stop drops it', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        b.note('/jobs')
        b.note('/applications')
        b.flush()
        expect(send).toHaveBeenLastCalledWith('/applications', 1, true, [])
        b.flush()
        expect(send).toHaveBeenCalledTimes(2)
        b.note('/jobs')
        b.stop()
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send).toHaveBeenCalledTimes(2)
    })

    it('sends the buffered events with the next ping, in order, and only once', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        b.note('/jobs')
        b.event({ at: 1, page: '/jobs', kind: 'page' })
        b.event({ at: 2, page: '/jobs', kind: 'button', label: 'offer_save_btn' })
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS) // nothing pending but events: still sent
        expect(send).toHaveBeenCalledTimes(2)
        expect(send.mock.calls[1][3]).toEqual([
            { at: 1, page: '/jobs', kind: 'page' },
            { at: 2, page: '/jobs', kind: 'button', label: 'offer_save_btn' },
        ])
        vi.advanceTimersByTime(5 * ACTIVITY_INTERVAL_MS)
        expect(send).toHaveBeenCalledTimes(2)
    })

    it('sends 100 events per ping and keeps the rest for the next pings, oldest first', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        b.note('/jobs')
        for (let i = 0; i < 250; i++) b.event({ at: i, page: '/jobs', kind: 'click' as const })
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send.mock.calls[1][3]).toHaveLength(100)
        expect(send.mock.calls[1][3][0].at).toBe(0)
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send.mock.calls[2][3].map((e: { at: number }) => e.at)).toEqual(Array.from({ length: 100 }, (_, i) => 100 + i))
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send.mock.calls[3][3].map((e: { at: number }) => e.at)).toEqual(Array.from({ length: 50 }, (_, i) => 200 + i))
        expect(send.mock.calls[3][1]).toBe(1)
        vi.advanceTimersByTime(5 * ACTIVITY_INTERVAL_MS)
        expect(send).toHaveBeenCalledTimes(4)
    })

    it('flushes every waiting event on leave, 100 per request, and drops the oldest past EVENTS_KEPT', () => {
        const send = vi.fn()
        const b = activityBatcher({ send })
        for (let i = 0; i < EVENTS_KEPT + 20; i++) b.event({ at: i, page: '/jobs', kind: 'page' })
        b.note('/jobs')
        b.flush()
        const leaving = send.mock.calls.filter((c) => c[2] === true)
        expect(leaving).toHaveLength(5)
        expect(leaving.every((c) => c[3].length === 100)).toBe(true)
        expect(leaving[0][3][0].at).toBe(20)
        b.event({ at: 9999, page: '/jobs', kind: 'page' })
        b.stop()
        vi.advanceTimersByTime(ACTIVITY_INTERVAL_MS)
        expect(send).toHaveBeenCalledTimes(5)
    })

    it('cuts a page path to 120 characters', () => {
        const send = vi.fn()
        activityBatcher({ send }).note('/' + 'a'.repeat(300))
        expect((send.mock.calls[0][0] as string).length).toBe(120)
    })
})
