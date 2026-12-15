'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Field, TextArea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { PageSpinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/ui/Toast'
import { useAdminTutorials, useSaveTutorial } from '@/hooks/useTutorials'
import type { AdminTutorial, TutorialEdit } from '@/types/tutorial'
import { clock } from '../tutorials/progress'

export const VIDEO_MAX_BYTES = 500 * 1024 * 1024

// TutorialModal publishes a new video, or changes the words and state of one (the file itself is not replaced).
function TutorialModal({ tutorial, onClose }: { tutorial?: AdminTutorial; onClose: () => void }) {
    const t = useTranslations('admin')
    const toast = useToast()
    const save = useSaveTutorial()
    const [error, setError] = useState('')

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        // The button pressed says whether the video is published or kept as a draft.
        const status = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') as TutorialEdit['status']
        const edit: TutorialEdit = {
            title: String(f.get('title') ?? '').trim(),
            description: String(f.get('description') ?? '').trim(),
            status,
            // A draft cannot pop up.
            welcome: status === 'published' && f.get('welcome') === 'on',
        }
        const file = f.get('file')
        if (!edit.title) return setError(t('tutTitleRequired'))
        if (!tutorial) {
            if (!(file instanceof File) || !file.size) return setError(t('tutFileRequired'))
            if (!file.type.startsWith('video/')) return setError(t('tutFileType'))
            if (file.size > VIDEO_MAX_BYTES) return setError(t('tutFileSize'))
        }
        setError('')
        save.mutate(
            { id: tutorial?.id, edit, file: file instanceof File ? file : undefined },
            {
                onSuccess: () => {
                    toast(t('tutSaved'))
                    onClose()
                },
                onError: () => setError(t('stateError')),
            },
        )
    }
    return (
        <Modal open onClose={onClose} title={tutorial ? t('tutEditTitle') : t('tutAddTitle')} width={560}>
            <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
                {tutorial ? null : <Field type="file" name="file" accept="video/mp4,video/webm,video/quicktime" label={t('tutFile')} className="pt-2" />}
                <Field name="title" label={t('tutName')} required maxLength={120} defaultValue={tutorial?.title} />
                <label className="flex flex-col gap-1.5 text-[13.5px] font-medium text-ink-2">
                    {t('tutDescription')}
                    <TextArea name="description" rows={3} maxLength={500} defaultValue={tutorial?.description} />
                </label>
                <label className="flex items-start gap-3 rounded-xl bg-violet-tint p-3 text-sm font-semibold">
                    <input type="checkbox" name="welcome" defaultChecked={!tutorial || tutorial.welcome || tutorial.status === 'draft'} className="mt-0.5 h-5 w-5 flex-none accent-violet" />
                    <span>
                        {t('tutWelcome')}
                        <span className="block text-xs font-normal text-ink-3">{t('tutWelcomeHint')}</span>
                    </span>
                </label>
                {error ? (
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {error}
                    </p>
                ) : null}
                {save.isPending && !tutorial ? (
                    <p role="status" className="m-0 text-sm text-ink-3">
                        {t('tutUploading')}
                    </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                    <Button type="submit" value="draft" variant="secondary" disabled={save.isPending}>
                        {t('tutDraft')}
                    </Button>
                    <Button type="submit" value="published" disabled={save.isPending}>
                        {t('tutPublish')}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}

// TutorialsAdminScreen is « Tutos »: the team's videos, which one pops up, and how they are watched.
export default function TutorialsAdminScreen() {
    const t = useTranslations('admin')
    const { data, isLoading, isError, refetch } = useAdminTutorials()
    const [editing, setEditing] = useState<AdminTutorial | null>(null)
    const [adding, setAdding] = useState(false)
    return (
        <div className="mx-auto flex max-w-[1376px] flex-col gap-6 px-4 pb-16 pt-6 sm:px-8 md:px-[60px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="m-0 font-display text-[34px] font-extrabold leading-[1.05] tracking-tightish">{t('tutTitle')}</h1>
                    <p className="m-0 max-w-[760px] text-base text-ink-3">{t('tutSubtitle')}</p>
                </div>
                <Button onClick={() => setAdding(true)}>{t('tutAdd')}</Button>
            </div>
            {isLoading ? <PageSpinner label={t('tutTitle')} /> : null}
            {isError ? (
                <div className="flex flex-wrap items-center gap-3">
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {t('stateError')}
                    </p>
                    <Button variant="secondary" size="sm" onClick={() => refetch()}>
                        {t('tutRetry')}
                    </Button>
                </div>
            ) : null}
            {data && !data.length ? <p className="m-0 text-sm text-ink-3">{t('tutEmpty')}</p> : null}
            <ul className="m-0 flex list-none flex-col rounded-[22px] border-[1.5px] border-ink bg-white px-5 py-2 shadow-card empty:hidden">
                {data?.map((v, i) => (
                    <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line-soft py-3.5 first:border-t-0">
                        <span className="w-6 flex-none text-sm font-bold">{i + 1}</span>
                        <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
                            <bdi className="text-[14.5px] font-semibold">{v.title}</bdi>
                            <span className="text-[13px] text-ink-3">
                                {v.failed ? t('tutFailed') : v.processing ? t('tutProcessing') : clock(v.duration)}
                                {v.welcome ? ` · ${t('tutWelcome')}` : ''}
                            </span>
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${v.status === 'published' ? 'bg-ok-bg text-ok-fg' : 'bg-fill text-ink-2'}`}>
                            {t(v.status === 'published' ? 'tutPublished' : 'tutDraft')}
                        </span>
                        <span className="text-[13px] text-ink-3">{t('tutStats', { plays: v.plays, completions: v.completions })}</span>
                        <Button variant="secondary" size="sm" aria-label={t('tutEditNamed', { name: v.title })} onClick={() => setEditing(v)}>
                            {t('tutEdit')}
                        </Button>
                    </li>
                ))}
            </ul>
            {adding ? <TutorialModal onClose={() => setAdding(false)} /> : null}
            {editing ? <TutorialModal tutorial={editing} onClose={() => setEditing(null)} /> : null}
        </div>
    )
}
