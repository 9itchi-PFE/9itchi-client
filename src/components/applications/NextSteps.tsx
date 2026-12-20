'use client'

import { useTranslations } from 'next-intl'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { useGmailStatus } from '@/hooks/useApplications'
import { cn } from '@/lib/cn'
import { nextSteps } from './nextSteps'

// NextSteps is the card under a CV that was just read: connect Gmail, pick an offer, apply in 1 click. It only points
// at the screens that already do each step.
export default function NextSteps({ className }: { className?: string }) {
    const t = useTranslations('nextSteps')
    const gmail = useGmailStatus()
    const steps = nextSteps(!!gmail.data?.connected)
    const current = steps.find((s) => s.current)

    return (
        <section aria-label={t('title')} className={cn('flex flex-col gap-3 rounded-xl border border-line bg-white p-[22px]', className)}>
            <h2 className="m-0 text-lg font-bold">{t('title')}</h2>
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
                {steps.map((s, i) => (
                    <li key={s.key} className="flex items-start gap-3">
                        <span
                            className={cn(
                                'mt-px flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full text-[12px] font-bold',
                                s.done ? 'bg-ok-bg text-ok-fg' : s.current ? 'bg-ink text-white' : 'bg-fill text-ink-3',
                            )}
                        >
                            {s.done ? <Icon name="check" size={12} /> : i + 1}
                        </span>
                        <span className="flex min-w-0 flex-col gap-0.5">
                            <strong className="text-[15px] font-semibold">{t(`${s.key}Title`)}</strong>
                            <span className="text-[13.5px] leading-normal text-ink-3">{t(`${s.key}Text`)}</span>
                        </span>
                    </li>
                ))}
            </ol>
            {current?.href ? (
                <ButtonLink
                    href={current.href}
                    variant="secondary"
                    className="w-full"
                    data-track="cta_click"
                    data-track-label={current.key === 'gmail' ? 'next_step_gmail' : 'next_step_offer'}
                >
                    {t(current.key === 'gmail' ? 'ctaGmail' : 'ctaOffer')}
                </ButtonLink>
            ) : null}
        </section>
    )
}
