'use client'

import { createContext, useCallback, useContext, useState, type PropsWithChildren } from 'react'
import { useTranslations } from 'next-intl'
import Paywall from '@/components/outreach/Paywall'
import { Icon } from '@/components/ui/icons'
import { Modal } from '@/components/ui/Modal'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/cn'
import { pagePath, quotaReasonOf, track, trackQuotaHit, type QuotaReason } from '@/lib/track'

// A Free student sees every section; only its actions are locked. A locked action shows a LockMark and opens the
// subscription Paywall in a modal (PaywallProvider, in SectionGate) instead of acting. A 402 of an action opens it too.
const PaywallContext = createContext<(reason?: QuotaReason) => void>(() => {})

export function PaywallProvider({ children }: PropsWithChildren) {
    const [open, setOpen] = useState(false)
    const show = useCallback((reason?: QuotaReason) => {
        if (reason) trackQuotaHit(reason)
        track('paywall_open', { page: pagePath(window.location.pathname), ...(reason ? { reason } : {}) })
        setOpen(true)
    }, [])
    const close = useCallback(() => setOpen(false), [])
    return (
        <PaywallContext.Provider value={show}>
            {children}
            <PaywallModal open={open} onClose={close} />
        </PaywallContext.Provider>
    )
}

export function PaywallModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const t = useTranslations('common')
    return (
        <Modal open={open} onClose={onClose} title={t('locked')}>
            <Paywall reason="plan" what="action" />
        </Modal>
    )
}

// useLock locks the actions of the given sections (app_<section>, or an AI limit): locked when none of them is open.
// guard(fn) runs fn when open, opens the Paywall when locked; paywall() opens it (a 402). loading: the quotas are
// not read yet (nothing is locked meanwhile).
export function useLock(...keys: string[]) {
    const { loading, opens } = useSections()
    const show = useContext(PaywallContext)
    const reason = quotaReasonOf(keys)
    const paywall = useCallback(() => show(reason), [show, reason])
    const locked = keys.length > 0 && !keys.some(opens)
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
