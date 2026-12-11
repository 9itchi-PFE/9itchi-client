'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { signIn } from 'next-auth/react'
import { trackAuthStart, trackSigninDone } from '@/lib/track'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import { AuthField, AuthHeading, FormError, SsoButtons, submitClass } from '../shared/AuthForm'
import { landingPath } from '../shared/landing'
import AuthLoading from '../shared/AuthLoading'

const providers: Record<string, string> = { google: 'Google', linkedin: 'LinkedIn' }

const SignIn = () => {
    const t = useTranslations('auth')
    const router = useRouter()
    const params = useSearchParams()
    const oauth = params.get('error')?.match(/^(google|linkedin|microsoft)_failed$/)?.[1]
    const [error, setError] = useState(oauth === 'microsoft' ? t('errMicrosoft') : oauth ? t('errOauth', { provider: providers[oauth] }) : '')
    const [busy, setBusy] = useState(false)
    const [opening, setOpening] = useState(false)

    const submit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        setBusy(true)
        setError('')
        trackAuthStart('signin', 'password')
        const email = String(form.get('email') ?? '').trim()
        const res = await signIn('credentials', { email, password: form.get('password'), redirect: false })
        if (res?.code === 'email_not_verified') {
            // A fresh code is already on its way: the next screen asks for it, then opens the page asked for.
            const next = new URLSearchParams({ email })
            const callback = params.get(REDIRECT_URL_KEY)
            if (callback) next.set(REDIRECT_URL_KEY, callback)
            router.push(`/auth/verify-email?${next}`)
            return
        }
        if (!res || res.error) {
            setBusy(false)
            setError(res?.error === 'CredentialsSignin' ? t('errCredentials') : t('errGeneric'))
            return
        }
        setOpening(true)
        trackSigninDone('password')
        router.replace(await landingPath(params.get(REDIRECT_URL_KEY)))
    }

    if (opening) return <AuthLoading title={t('callback')} text={t('callbackText')} />
    return (
        <>
            <AuthHeading title={t('loginTitle')} subtitle={t('loginSubtitle')} switchLabel={t('loginSwitch')} switchHref="/auth/signup" />
            <SsoButtons />
            <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
                <FormError message={error} />
                <AuthField label={t('email')} name="email" type="email" autoComplete="email" required placeholder={t('emailPlaceholder')} />
                <AuthField
                    label={t('password')}
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder={t('passwordPlaceholder')}
                />
                <Link href="/auth/forgot-password" className="hit self-end text-sm font-medium underline">
                    {t('forgot')}
                </Link>
                <button type="submit" disabled={busy} className={submitClass}>
                    {busy ? t('loggingIn') : t('login')}
                </button>
            </form>
        </>
    )
}

export default SignIn
