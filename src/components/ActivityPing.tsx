'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useSessionContext } from '@/components/auth/AuthProvider/SessionContext'
import { activityBatcher } from '@/lib/activity'
import ActivityService from '@/services/ActivityService'

// ActivityPing tells account-api (first party, no Umami) that a signed-in student is really using the site: every
// click and route change is counted, and at most one ping per minute is sent while there were some (page, count;
// never what was clicked or typed). A page left or hidden sends what is pending. Nothing for an admin or when
// signed out. A silent session renewal is not an interaction.
export default function ActivityPing() {
    const { user, token } = useSessionContext()
    const pathname = usePathname()
    const active = user?.role === 'candidate' && !!token
    const batcher = useRef<ReturnType<typeof activityBatcher> | null>(null)

    useEffect(() => {
        if (!active) return
        const b = activityBatcher({ send: (page, n, leaving) => (leaving ? ActivityService.pingOnLeave(page, n) : void ActivityService.ping(page, n)) })
        batcher.current = b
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
            b.stop()
            batcher.current = null
        }
    }, [active])

    // The page opened and each route change count as an interaction.
    useEffect(() => {
        batcher.current?.note(pathname)
    }, [active, pathname])

    return null
}
