'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { Select } from '@/components/ui/Select'
import type { PublicFacet } from '@/types/job'

// SearchForm is the search of the public lists: words (subject, skill or company) and a city. It sends a plain GET
// to /offres, which opens the city's own page when one is picked; it works without JavaScript but for the city list.
export default function SearchForm({ q, city, cities }: { q?: string; city?: string; cities: PublicFacet[] }) {
    const t = useTranslations('public.list')
    return (
        <form id="recherche" action="/offres" method="get" role="search" className="flex w-full flex-col gap-3 md:flex-row md:items-end">
            <label className="flex min-w-0 flex-col gap-1.5 md:flex-[1_1_320px]">
                <span className="text-[13px] font-semibold text-ink-2">{t('searchLabel')}</span>
                <span className="flex h-12 items-center gap-2.5 rounded-[12px] border border-line-strong bg-white px-3.5 focus-within:border-ink">
                    <Icon name="search" className="flex-none text-ink-3" />
                    <input
                        name="q"
                        type="search"
                        defaultValue={q}
                        maxLength={100}
                        placeholder={t('searchPlaceholder')}
                        className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
                    />
                </span>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 md:flex-[0_1_260px]">
                <span className="text-[13px] font-semibold text-ink-2">{t('cityLabel')}</span>
                <Select name="ville" defaultValue={city ?? ''} className="h-12">
                    <option value="">{t('anyCity')}</option>
                    {cities.map((c) => (
                        <option key={c.slug} value={c.slug}>
                            {c.name}
                        </option>
                    ))}
                </Select>
            </label>
            <Button type="submit" size="lg" className="h-12 md:w-auto">
                {t('searchButton')}
            </Button>
        </form>
    )
}
