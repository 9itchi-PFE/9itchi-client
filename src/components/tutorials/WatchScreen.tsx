'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { PageSpinner } from '@/components/ui/Spinner'
import { useTutorials } from '@/hooks/useTutorials'
import { cn } from '@/lib/cn'
import { clock } from './progress'
import TutorialPlayer from './TutorialPlayer'

// WatchScreen plays one tutorial, with the others beside it in the team's order.
export default function WatchScreen({ id }: { id: string }) {
    const t = useTranslations('tutorials')
    const { data, isLoading } = useTutorials()
    if (isLoading) return <PageSpinner label={t('loading')} />
    const items = data?.items ?? []
    const video = items.find((v) => v.id === id)
    return (
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 pb-16 pt-6 sm:px-8">
            <Link href="/tutos" className="hit self-start text-sm font-semibold no-underline">
                {t('back')}
            </Link>
            {!video ? <p className="m-0 text-sm text-ink-3">{t('notFound')}</p> : null}
            <div className="flex flex-col gap-7 lg:flex-row lg:items-start">
                {video ? (
                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                        <TutorialPlayer key={video.id} tutorial={video} />
                        <h1 className="m-0 text-[28px] font-extrabold leading-[1.2]">{video.title}</h1>
                        <p className="m-0 text-[15px] leading-[1.6] text-ink-2">{video.description}</p>
                    </div>
                ) : null}
                <aside aria-label={t('next')} className="flex w-full flex-col gap-1 rounded-2xl border border-line bg-white p-3.5 lg:w-[340px] lg:flex-none">
                    <h2 className="m-0 px-2 py-1.5 font-sans text-sm font-bold">{t('next')}</h2>
                    {items.map((v, i) => (
                        <Link
                            key={v.id}
                            href={`/tutos/${v.id}`}
                            aria-current={v.id === id ? 'page' : undefined}
                            className={cn('flex items-center gap-3 rounded-[10px] px-2 py-2.5 text-ink no-underline hover:text-ink', v.id === id ? 'bg-violet-soft' : 'hover:bg-fill')}
                        >
                            <span
                                className={cn(
                                    'flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] font-bold',
                                    v.id === id ? 'bg-violet text-white' : v.completed ? 'bg-ok-bg text-ok-fg' : 'bg-fill text-ink-2',
                                )}
                            >
                                {v.completed && v.id !== id ? '✓' : i + 1}
                            </span>
                            <span className="min-w-0 flex-1 text-sm font-medium leading-[1.4]">{v.title}</span>
                            <span className="text-xs text-ink-3">{clock(v.duration)}</span>
                        </Link>
                    ))}
                </aside>
            </div>
        </div>
    )
}
