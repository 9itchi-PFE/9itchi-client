'use client'

import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import Paywall from '@/components/outreach/Paywall'
import { Icon } from '@/components/ui/icons'
import { Modal } from '@/components/ui/Modal'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/cn'
import { pagePath, quotaReasonOf, track, trackQuotaHit, type QuotaReason } from '@/lib/track'
import { isLockReason, reasonOf, rememberOrigin, type LockReason } from './billing'

// A Free student sees every section; only its actions are locked. A locked action shows a LockMark and opens the
// subscription Paywall in a modal (PaywallProvider, in SectionGate) instead of acting. A 402 of an action opens it too.
// The Paywall speaks of what was locked (LockReason); every open is counted with the quota reason when there is one.
const PaywallContext = createContext<(reason?: LockReason, quota?: QuotaReason) => void>(() => {})

export function PaywallProvider({ children }: PropsWithChildren) {
    const [reason, setReason] = useState<LockReason | null>(null)
    const path = usePathname()
    const show = useCallback((why: LockReason = 'action', quota?: QuotaReason) => {
        if (quota) trackQuotaHit(quota)
        track('paywall_open', { page: pagePath(window.location.pathname), reason: quota ?? why })
        setReason(why)
    }, [])
    const close = useCallback(() => setReason(null), [])
    // The last page seen outside the subscription screen is where « continue » returns after paying.
    useEffect(() => {
        rememberOrigin(`${path}${window.location.search}`)
    }, [path])
    return (
        <PaywallContext.Provider value={show}>
            {children}
            <PaywallModal open={reason !== null} reason={reason ?? 'action'} onClose={close} />
        </PaywallContext.Provider>
    )
}

export function PaywallModal({ open, reason = 'action', onClose }: { open: boolean; reason?: LockReason; onClose: () => void }) {
    const t = useTranslations('common')
    return (
        <Modal open={open} onClose={onClose} title={t('locked')}>
            <Paywall reason="plan" what={reason} />
        </Modal>
    )
}

// useLock locks the actions of the given sections (app_<section>, or an AI limit): locked when none of them is open.
// guard(fn) runs fn when open, opens the Paywall when locked; paywall() opens it (a 402). loading: the quotas are
// not read yet (nothing is locked meanwhile). paywall(reason) says what was locked (default: from the keys; a click
// handler may pass its event, which is ignored).
export function useLock(...keys: string[]) {
    const { loading, opens } = useSections()
    const open = useContext(PaywallContext)
    const quota = quotaReasonOf(keys)
    const locked = keys.length > 0 && !keys.some(opens)
    const dflt = reasonOf(keys)
    const paywall = (reason?: unknown) => open(isLockReason(reason) ? reason : dflt, quota)
    const guard =
        <A extends unknown[]>(fn: (...args: A) => unknown) =>
        (...args: A) => {
            if (locked) paywall()
            else fn(...args)
        }
    return { locked, loading, guard, paywall }
}

// LockMark is the small lock drawn on a locked action or section.
export function LockMark({ size = 14, className }: { size?: number; className?: string }) {
    const t = useTranslations('common')
    return (
        <span role="img" aria-label={t('locked')} className={cn('inline-flex flex-none', className)}>
            <Icon name="lock" size={size} />
        </span>
    )
}
