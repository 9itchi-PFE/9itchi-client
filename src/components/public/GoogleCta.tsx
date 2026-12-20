'use client'

import { useTranslations } from 'next-intl'
import { accountUrl } from '@/components/auth/shared/AuthForm'
import { rememberReturn } from '@/components/auth/shared/authReturn'
import { cn } from '@/lib/cn'
import { withFirstTouch } from '@/lib/attribution'
import { trackAuthStart } from '@/lib/track'

// GoogleCta is the one-tap way in on the public pages: it goes straight to Google (account-api /auth/google), counts
// signup_cta like the /auth/signup links do plus signup_start (provider google), and keeps `to` (a same-site path,
// e.g. the offer being read) so the way back opens it. `source` names the button in the event (data-track-label).
export function GoogleCta({ to, source, className }: { to?: string; source: string; className?: string }) {
    const t = useTranslations('public.cta')
    const base = `${accountUrl()}/auth/google`
    return (
        <a
            href={base}
            data-track="signup_cta"
            data-track-label={source}
            onClick={(e) => {
                // The first touch is read from the browser, so it is added when the link is clicked.
                e.currentTarget.href = withFirstTouch(base)
                trackAuthStart('signup', 'google')
                rememberReturn(to)
            }}
            className={cn(
                'flex h-[52px] w-full cursor-pointer items-center justify-center gap-3 rounded-[14px] border-0 bg-ink px-5 text-[15.5px] font-semibold text-white no-underline transition-colors hover:bg-black hover:text-white',
                className,
            )}
        >
            <span aria-hidden className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element -- a 18 px logo, like the SSO buttons */}
                <img src="/img/google.png" alt="" width={18} height={18} />
            </span>
            {t('google')}
        </a>
    )
}

// CtaNote is the reassurance under a sign-up button: what Google hands over, and that nothing leaves without the student.
export function CtaNote({ className }: { className?: string }) {
    const t = useTranslations('public.cta')
    return (
        <p className={cn('m-0 flex flex-col gap-1 text-[13px] leading-snug text-ink-3', className)}>
            <span>{t('noteAccount')}</span>
            <span>{t('noteSend')}</span>
        </p>
    )
}

// StickyCta is the phone's bar at the foot of a public page: Google in one tap, with a line to say why (hint).
export function StickyCta({ to, hint, source }: { to?: string; hint: string; source: string }) {
    const t = useTranslations('public.cta')
    return (
        <aside
            aria-label={t('barLabel')}
            className="fixed inset-x-0 bottom-0 z-30 flex flex-col gap-1.5 border-t border-line-soft bg-white/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_20px_rgba(16,24,40,.08)] backdrop-blur lg:hidden"
        >
            <GoogleCta to={to} source={source} className="h-12" />
            <span className="text-center text-[12.5px] leading-tight text-ink-3">{hint}</span>
        </aside>
    )
}
