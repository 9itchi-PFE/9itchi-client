'use client'

import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icons'
import { useMyOfferBanner } from '@/hooks/usePlans'
import { offerOff } from './OfferBanner'

// SellLines sit under the title of the subscribe screen: what the subscription really does (facts of the product only)
// and, while an offer runs (the one the countdown banner shows on the other pages), when it ends.
export default function SellLines() {
    const t = useTranslations('billing')
    const locale = useLocale()
    const format = useFormatter()
    const offer = useMyOfferBanner().data?.offer ?? null
    const ends = offer ? new Date(offer.ends_at) : null
    const live = offer && ends && ends.getTime() > Date.now()
    const key = offer?.kind === 'promo' ? 'offerNowPromo' : offer?.kind === 'sale' ? 'offerNowSale' : 'offerNowLaunch'
    return (
        <div className="flex flex-col items-start gap-3">
            <p className="m-0 flex max-w-[700px] items-start gap-2.5 text-[15px] leading-[1.55] text-ink-2">
                <span className="mt-0.5 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-lime text-ink">
                    <Icon name="check" size={12} strokeWidth={3} />
                </span>
                {t('proof')}
            </p>
            {live ? (
                <p role="status" className="m-0 rounded-full bg-lime px-3.5 py-1.5 text-[13.5px] font-bold leading-[1.4]">
                    {t(key, {
                        code: offer.code ?? '',
                        name: offer.name ?? '',
                        off: offerOff(t, locale, offer),
                        date: format.dateTime(ends, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }),
                    })}
                </p>
            ) : null}
        </div>
    )
}
