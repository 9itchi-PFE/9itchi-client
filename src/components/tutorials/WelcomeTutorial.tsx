'use client'

import { useCallback } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTutorials, useWelcomeSeen } from '@/hooks/useTutorials'
// The player is heavy: only the visit that shows the video downloads it.
const TutorialPlayer = dynamic(() => import('./TutorialPlayer'), { ssr: false, loading: () => <div className="aspect-video w-full rounded-2xl bg-ink" /> })

// WelcomeTutorial pops up the video the team chose, once per student: the service remembers who closed it.
export default function WelcomeTutorial() {
    const t = useTranslations('tutorials')
    const path = usePathname()
    const { data } = useTutorials()
    const { mutate } = useWelcomeSeen()
    const video = data?.items.find((v) => v.id === data.welcome)
    const id = video?.id
    const close = useCallback(() => {
        if (id) mutate(id)
    }, [id, mutate])
    // On the tutorials' own pages the video is already in reach.
    if (!video || path.startsWith('/tutos')) return null
    return (
        <Modal open onClose={close} title={video.title} width={720}>
            {video.description ? <p className="m-0 text-[15px] text-ink-3">{video.description}</p> : null}
            <TutorialPlayer tutorial={video} />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <ButtonLink href="/tutos" variant="link" size="sm" onClick={close}>
                    {t('seeAll')}
                </ButtonLink>
                <Button variant="secondary" onClick={close}>
                    {t('skip')}
                </Button>
            </div>
        </Modal>
    )
}
