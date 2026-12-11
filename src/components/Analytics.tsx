'use client'

import Script from 'next/script'
import { useEffect } from 'react'
import { pagePath, track, trackDeclared } from '@/lib/track'

// Analytics loads Umami (page views, no cookies) and counts every click on a sign-up link as signup_cta, with the
// page it came from. Any element with data-track="<event>" counts as that event (when it is in TRACK_EVENTS), with
// the page and its data-track-* attributes (data-track-plan="x" is {plan: 'x'}). Query strings are left out of page views (searches, reset codes); fragments never reach it.
// domain: only that host is counted, so local and test runs add nothing.
export default function Analytics({ websiteId, domain }: { websiteId: string; domain: string }) {
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            const target = e.target instanceof Element ? e.target : null
            const page = pagePath(window.location.pathname)
            if (target?.closest('a[href^="/auth/signup"]')) track('signup_cta', { page })
            trackDeclared(target, page)
        }
        document.addEventListener('click', onClick, true)
        return () => document.removeEventListener('click', onClick, true)
    }, [])
    return (
        <Script
            src="https://cloud.umami.is/script.js"
            strategy="afterInteractive"
            data-website-id={websiteId}
            data-domains={domain}
            data-exclude-search="true"
        />
    )
}
