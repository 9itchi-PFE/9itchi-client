'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useSessionContext } from '@/components/auth/AuthProvider/SessionContext'
import { activityBatcher, canPing } from '@/lib/activity'
import { recordPageView, setActivitySink } from '@/lib/track'
import ActivityService from '@/services/ActivityService'

// ActivityPing tells account-api (first party, no Umami) that a signed-in student is really using the site: every
// click and route change is counted, and at most one ping per minute is sent while there were some (page, count and
// the click trail: page views and the same privacy-filtered click labels Umami gets, recorded by lib/track, never
// what was typed). A page left or hidden sends what is pending. Nothing for an admin or when signed out. A silent
// session renewal is not an interaction.
export default function ActivityPing() {
    const { user, token } = useSessionContext()
    const pathname = usePathname()
    const active = canPing(user?.role, token)
    const batcher = useRef<ReturnType<typeof activityBatcher> | null>(null)

    useEffect(() => {
        if (!active) return
        const b = activityBatcher({
            send: (page, n, leaving, events) => (leaving ? ActivityService.pingOnLeave(page, n, events) : void ActivityService.ping(page, n, events)),
        })
        batcher.current = b
        setActivitySink(b.event)
        const onClick = (e: MouseEvent) => {
            if (e.isTrusted) b.note(window.location.pathname)
        }
        const onHide = () => {
            if (document.visibilityState === 'hidden') b.flush()
        }
        document.addEventListener('click', onClick, true)
        document.addEventListener('visibilitychange', onHide)
        window.addEventListener('pagehide', b.flush)
        return () => {
            document.removeEventListener('click', onClick, true)
            document.removeEventListener('visibilitychange', onHide)
            window.removeEventListener('pagehide', b.flush)
            setActivitySink(null)
            b.stop()
            batcher.current = null
        }
    }, [active])

    // The page opened and each route change count as an interaction and as a page view in the click trail.
    useEffect(() => {
        if (!active) return
        recordPageView(pathname)
        batcher.current?.note(pathname)
    }, [active, pathname])

    return null
}
