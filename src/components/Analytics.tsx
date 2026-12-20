'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { autoClick, beforeSend, flushIdentity, isPublicPage, pagePath, track, trackDeclared, trackUiError } from '@/lib/track'

// Analytics loads Umami (page views, no cookies) and counts clicks:
//  - a click on a sign-up link is signup_cta, with the page it came from;
//  - an element with data-track="<event>" is that event (when it is in TRACK_EVENTS), with the page and its
//    data-track-* attributes (data-track-plan="x" is {plan: 'x'});
//  - any other link or button is link_click / button_click (autoClick; data-track-ignore turns it off for a subtree).
// It also counts script errors (ui_error) and how far a public page was read (scroll_depth 50, 90).
// Page views: query strings are left out (searches, reset codes; fragments never reach it), ids are folded and /admin
// is dropped by beforeSend, which also drops bots (navigator.webdriver, crawler and headless user agents). domain: only that host is counted, so local and test runs add nothing.
export default function Analytics({ websiteId, domain }: { websiteId: string; domain: string }) {
    const pathname = usePathname()
    // The Script reads the hook by its global name; set it before the script can load.
    if (typeof window !== 'undefined') (window as unknown as Record<string, unknown>).umamiBeforeSend = beforeSend

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            const target = e.target instanceof Element ? e.target : null
            const page = pagePath(window.location.pathname)
            if (target?.closest('a[href^="/auth/signup"]')) track('signup_cta', { page })
            trackDeclared(target, page)
            autoClick(target, page)
        }
        const onError = () => trackUiError('js')
        document.addEventListener('click', onClick, true)
        window.addEventListener('error', onError)
        window.addEventListener('unhandledrejection', onError)
        return () => {
            document.removeEventListener('click', onClick, true)
            window.removeEventListener('error', onError)
            window.removeEventListener('unhandledrejection', onError)
        }
    }, [])

    useEffect(() => {
        const page = pagePath(pathname)
        if (!isPublicPage(page)) return
        const sent = new Set<number>()
        const onScroll = () => {
            const total = document.documentElement.scrollHeight
            if (total <= 0) return
            const read = ((window.scrollY + window.innerHeight) / total) * 100
            for (const depth of [50, 90]) {
                if (read >= depth && !sent.has(depth)) {
                    sent.add(depth)
                    track('scroll_depth', { page, depth })
                }
            }
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [pathname])

    return (
        <Script
            src="https://cloud.umami.is/script.js"
            strategy="afterInteractive"
            data-website-id={websiteId}
            data-domains={domain}
            data-exclude-search="true"
            data-before-send="umamiBeforeSend"
            onLoad={flushIdentity}
        />
    )
}
