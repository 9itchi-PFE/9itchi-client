'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { isAxiosError } from 'axios'
import { LockMark, useLock } from '@/components/billing/Lock'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/ui/Toast'
import { useGmailStatus, useRevokeGmail } from '@/hooks/useApplications'
import { cn } from '@/lib/cn'
import EmailService from '@/services/EmailService'
import type { MailProvider } from '@/types/application'

const providerName: Record<MailProvider, string> = { google: 'Gmail', microsoft: 'Outlook' }

// GmailCard shows whether emails can leave from the student's mailbox (Gmail or Outlook) and connects one. back is
// the page Google or Microsoft returns to (GmailScreen reads outreach_return).
export default function GmailCard({ back, className }: { back: string; className?: string }) {
    const t = useTranslations('outreach')
    const toast = useToast()
    const gmail = useGmailStatus()
    const revoke = useRevokeGmail()
    const lock = useLock('app_applications', 'app_outreach')
    const [busy, setBusy] = useState(false)
    const connected = !!gmail.data?.connected
    const provider = providerName[gmail.data?.provider ?? 'google']

    const enable = async (p: MailProvider) => {
        if (lock.locked) return lock.paywall()
        setBusy(true)
        try {
            const { data } = await EmailService.connectGmail(p)
            sessionStorage.setItem('outreach_return', back)
            window.location.assign(data.url)
        } catch (e) {
            setBusy(false)
            if (isAxiosError(e) && e.response?.status === 402) lock.paywall()
            else toast(t('unavailable'))
        }
    }

    return (
        <section className={cn('flex flex-wrap items-center gap-3 rounded-[16px] border border-line-soft bg-white p-4', className)}>
            <span className={cn('flex h-10 w-10 flex-none items-center justify-center rounded-xl', connected ? 'bg-ok-bg text-ok-fg' : 'bg-fill text-ink-2')}>
                <Icon name={connected ? 'check' : 'send'} />
            </span>
            <span className="flex min-w-0 flex-[1_1_180px] flex-col gap-0.5">
                <strong className="text-[15px]">{t('gmailTitle')}</strong>
                <span className="break-words text-[13.5px] text-ink-3">
                    {gmail.isLoading ? (
                        <Spinner label={t('loading')} size={28} />
                    ) : connected ? (
                        `${t('connectedAs', { email: gmail.data?.email ?? '' })} · ${provider}`
                    ) : (
                        t('notConnected')
                    )}
                </span>
            </span>
            {connected ? (
                <Button variant="ghost" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate()}>
                    {t('disable')}
                </Button>
            ) : (
                <span className="flex flex-wrap gap-2">
                    <Button size="sm" className="gap-1.5" disabled={busy || gmail.isLoading} onClick={() => enable('google')}>
                        {lock.locked ? <LockMark size={13} /> : null}
                        {t('enable')}
                    </Button>
                    <Button variant="secondary" size="sm" className="gap-1.5" disabled={busy || gmail.isLoading} onClick={() => enable('microsoft')}>
                        {lock.locked ? <LockMark size={13} /> : null}
                        {t('enableOutlook')}
                    </Button>
                </span>
            )}
        </section>
    )
}
