'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { PageSpinner } from '@/components/ui/Spinner'
import { useTutorials } from '@/hooks/useTutorials'
import { clock, seenCount } from './progress'

// TutorialsScreen is « Tutos »: every published video and how far the student got in each.
export default function TutorialsScreen() {
    const t = useTranslations('tutorials')
    const { data, isLoading, isError, refetch } = useTutorials()
    if (isLoading) return <PageSpinner label={t('loading')} />
    const items = data?.items ?? []
    const seen = seenCount(items)
    return (
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-7 px-4 pb-16 pt-6 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="m-0 text-[34px] font-extrabold leading-[1.1]">{t('title')}</h1>
                    <p className="m-0 text-[15px] text-ink-3">{t('subtitle')}</p>
                </div>
                {items.length ? (
                    <div className="flex w-full max-w-[280px] flex-col gap-2 text-[13px] font-semibold">
                        <span>{t('progress', { seen, total: items.length })}</span>
                        <span className="h-2 overflow-hidden rounded-full bg-fill">
                            <span className="block h-full rounded-full bg-violet" style={{ width: `${(seen / items.length) * 100}%` }} />
                        </span>
                    </div>
                ) : null}
            </div>
            {isError ? (
                <div className="flex flex-wrap items-center gap-3">
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {t('error')}
                    </p>
                    <Button variant="secondary" size="sm" onClick={() => refetch()}>
                        {t('retry')}
                    </Button>
                </div>
            ) : null}
            {data && !items.length ? <p className="m-0 text-sm text-ink-3">{t('empty')}</p> : null}
            <ul className="m-0 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((v) => (
                    <li key={v.id}>
                        <Link
                            href={`/tutos/${v.id}`}
                            className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-3 text-ink no-underline hover:border-ink hover:text-ink"
                        >
                            <span
                                className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[10px] bg-ink bg-cover bg-center"
                                style={{ backgroundImage: `url(https://image.mux.com/${v.playback_id}/thumbnail.webp?width=640)` }}
                            >
                                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-lime text-ink">
                                    <Icon name="play" size={22} fill="currentColor" />
                                </span>
                                <span className="absolute bottom-2.5 end-2.5 rounded-md bg-white px-2 py-0.5 text-xs font-semibold">{clock(v.duration)}</span>
                                <span className="absolute bottom-0 start-0 h-1 bg-lime" style={{ width: `${v.completed ? 100 : v.percent}%` }} />
                            </span>
                            <span className="px-1 text-base font-semibold leading-[1.4]">{v.title}</span>
                            <span className="px-1 pb-1 text-[13px] text-ink-3">{t(v.completed ? 'seen' : v.percent ? 'started' : 'toSee')}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    )
}
