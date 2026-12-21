'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { signIn } from 'next-auth/react'
import { trackSigninDone } from '@/lib/track'
import { takeReturn } from '../shared/authReturn'
import { landingPath } from '../shared/landing'
import AuthLoading from '../shared/AuthLoading'

// OAuthCallback receives the tokens account-api puts in the URL fragment after Google, Microsoft or LinkedIn
// (the fragment never reaches a server log), plus `is_new=1` when that login created the account; it removes the
// whole fragment from the address bar and opens the session.
const OAuthCallback = () => {
    const t = useTranslations('auth')
    const router = useRouter()
    const done = useRef(false)
    useEffect(() => {
        if (done.current) return
        done.current = true
        const hash = new URLSearchParams(window.location.hash.slice(1))
        window.history.replaceState(null, '', window.location.pathname)
        const access = hash.get('access_token')
        const refresh = hash.get('refresh_token')
        const isNew = hash.get('is_new') === '1'
        if (!access || !refresh) return router.replace('/auth/signin?error=google_failed')
        ;(async () => {
            const res = await signIn('tokens', { access_token: access, refresh_token: refresh, redirect: false })
            if (!res || res.error) return router.replace('/auth/signin?error=google_failed')
            const to = await landingPath(takeReturn())
            trackSigninDone(undefined, isNew)
            router.replace(to)
        })()
    }, [router])
    return <AuthLoading title={t('callback')} text={t('callbackText')} />
}

export default OAuthCallback
