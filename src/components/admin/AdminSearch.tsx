'use client'

import { useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'

// AdminSearch is the search box of an admin list: a magnifier, what the admin types, and a button that clears it.
// The focus ring is drawn around the whole box, not the bare input inside it.
// It sits in the list's toolbar beside its filters; its label is read by screen readers, the hint shows in the box,
// and while something is typed, how many items it finds.
export default function AdminSearch({
    value,
    onChange,
    hint,
    count,
    className,
}: {
    value: string
    onChange: (value: string) => void
    hint: string
    // count: how many items the search finds, shown while something is typed (undefined while it loads).
    count?: number
    className?: string
}) {
    const t = useTranslations('admin')
    const input = useRef<HTMLInputElement>(null)
    return (
        <div
            role="search"
            className={cn(
                'flex h-11 w-full min-w-0 items-center gap-2 rounded-[12px] border border-line-strong bg-white ps-3.5 pe-1.5 focus-within:border-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-violet sm:w-[320px]',
                className,
            )}
        >
            <Icon name="search" className="flex-none text-ink-3" />
            <input
                ref={input}
                type="search"
                aria-label={t('search')}
                placeholder={hint}
                maxLength={100}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape' && value) {
                        e.preventDefault()
                        onChange('')
                    }
                }}
                className="admin-search h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-4 focus-visible:outline-none"
            />
            {value.trim() && count !== undefined ? (
                <span aria-live="polite" className="flex-none whitespace-nowrap text-[13px] font-semibold text-ink-3">
                    {t('searchFound', { count })}
                </span>
            ) : null}
            {value ? (
                <button
                    type="button"
                    aria-label={t('searchClear')}
                    onClick={() => {
                        onChange('')
                        input.current?.focus()
                    }}
                    className="hit flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-fill text-base leading-none text-ink-2 hover:bg-fill-3 hover:text-ink"
                >
                    ×
                </button>
            ) : null}
        </div>
    )
}
