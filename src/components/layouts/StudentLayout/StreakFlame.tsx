'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSessionContext } from '@/components/auth/AuthProvider'
import { Icon } from '@/components/ui/icons'
import { useStreak } from '@/hooks/useStreak'
import { canPing } from '@/lib/activity'
import { cn } from '@/lib/cn'
import { flameCount, weekDots, weekProgress, streakHint } from '@/lib/streak'
import { track } from '@/lib/track'
import type { Streak } from '@/types/streak'

// StreakPanel is what the flame opens: the 7 days, the week goal, the best streak, the rule in plain words and one
// encouraging line. Nothing about what could be lost.
export function StreakPanel({ streak, locale, id, onClose }: { streak: Streak; locale: string; id?: string; onClose?: () => void }) {
    const t = useTranslations('streak')
    const common = useTranslations('common')
    const dots = weekDots(streak.week, locale)
    const hint = streakHint(streak)
    return (
        <div
            id={id}
            role="dialog"
            aria-label={t('title')}
            tabIndex={-1}
            className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 text-start shadow-nav outline-none"
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="m-0 text-sm font-semibold text-ink">{t('title')}</p>
                    <p className="m-0 text-[22px] font-bold leading-tight text-ink">{t('current', { count: streak.current })}</p>
                </div>
                {onClose ? (
                    <button
                        type="button"
                        aria-label={common('close')}
                        onClick={onClose}
                        className="flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-fill p-0 text-ink-2"
                    >
                        <span aria-hidden="true" className="text-lg leading-none">
                            ×
                        </span>
                    </button>
                ) : null}
            </div>
            <ul aria-label={t('week')} className="m-0 flex list-none justify-between gap-1 p-0">
                {dots.map((d) => (
                    <li key={d.day} className="flex flex-col items-center gap-1" data-lit={d.lit ? '1' : '0'} data-today={d.today ? '1' : '0'}>
                        <span aria-hidden="true" className="text-[11px] font-medium uppercase text-ink-3">
                            {d.label}
                        </span>
                        <span
                            aria-hidden="true"
                            className={cn(
                                'flex h-7 w-7 items-center justify-center rounded-full border',
                                d.lit ? 'border-[#EA580C] bg-[#EA580C] text-white' : 'border-line bg-fill text-transparent',
                                d.today && 'ring-2 ring-ink ring-offset-2',
                            )}
                        >
                            <Icon name="check" size={14} />
                        </span>
                        <span className="sr-only">
                            {t(d.lit ? (d.today ? 'dotLitToday' : 'dotLit') : d.today ? 'dotUnlitToday' : 'dotUnlit', { day: d.label })}
                        </span>
                    </li>
                ))}
            </ul>
            <p className="m-0 text-sm font-semibold text-ink">{t('weekCount', { count: weekProgress(streak), goal: streak.week_goal })}</p>
            <p className="m-0 text-sm text-ink-2">{t('best', { count: streak.best })}</p>
            <p className="m-0 text-sm text-ink-2">{t('rule', { pages: streak.lit_min_pages, actions: streak.lit_min_interactions })}</p>
            <p className="m-0 text-sm font-medium text-ink">{t(hint === 'lit' ? 'hintLit' : hint === 'open' ? 'hintOpen' : 'hintStart')}</p>
            {streak.freeze_used ? <p className="m-0 text-sm text-ink-2">{t('freeze')}</p> : null}
        </div>
    )
}

// StreakView is the header button (flame + number; lit when today counts, muted until then) and its popover.
export function StreakView({ streak, locale }: { streak: Streak; locale: string }) {
    const t = useTranslations('streak')
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    const id = useId()
    useEffect(() => {
        if (!open) return
        ref.current?.querySelector<HTMLElement>('[role="dialog"]')?.focus()
        const close = (e: MouseEvent | KeyboardEvent) => {
            if (e instanceof KeyboardEvent) {
                if (e.key !== 'Escape') return
                setOpen(false)
                button.current?.focus()
            } else if (!ref.current?.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', close)
        return () => {
            document.removeEventListener('mousedown', close)
            document.removeEventListener('keydown', close)
        }
    }, [open])
    const lit = streak.today_lit
    return (
        <div ref={ref} className="sm:relative">
            <button
                ref={button}
                type="button"
                data-track-label="streak_menu"
                data-lit={lit ? '1' : '0'}
                aria-label={streak.current > 0 ? t('button', { count: streak.current }) : t('buttonNone')}
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-controls={open ? id : undefined}
                onClick={() => {
                    if (!open) track('streak_open')
                    setOpen((o) => !o)
                }}
                className={cn(
                    'flex h-10 flex-none cursor-pointer items-center gap-1 rounded-full border px-3 text-sm font-bold tabular-nums',
                    lit ? 'border-[#FDBA74] bg-[#FFF4E5] text-[#C2410C]' : 'border-line bg-white text-ink-3',
                )}
            >
                <Icon name="flame" size={18} fill={lit ? '#FB923C' : 'none'} />
                <span aria-hidden="true">{flameCount(streak.current)}</span>
            </button>
            {open ? (
                <div className="absolute inset-x-3 top-full z-30 mt-1 sm:inset-x-auto sm:end-0 sm:top-12 sm:mt-0 sm:w-80">
                    <StreakPanel streak={streak} locale={locale} id={id} onClose={() => setOpen(false)} />
                </div>
            ) : null}
        </div>
    )
}

// StreakFlame sits in the student header. Hidden for an admin, when signed out, and while there is nothing to show
// (loading, account-api too old, any error): a flame that cannot be read is simply absent.
export default function StreakFlame() {
    const { user, token } = useSessionContext()
    const enabled = canPing(user?.role, token)
    const { data } = useStreak(enabled)
    const locale = useLocale()
    if (!enabled || !data) return null
    return <StreakView streak={data} locale={locale} />
}
