'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { TextArea } from '@/components/ui/Field'
import { Icon } from '@/components/ui/icons'
import { useMarkRead, useMessages, useSendMessage } from '@/hooks/useChat'
import { cn } from '@/lib/cn'
import type { Conversation } from '@/types/chat'
import { IMAGE_TYPES, MAX_MESSAGE, byDay, draft, imageAllowed, isMine, type Viewer } from './chat'

// Thread is one conversation: its messages day by day, and the field to answer. The reader's messages sit at the
// end of the line on a dark bubble, the other side's at the start on a white one.
export function Thread({ conversation, viewer, className }: { conversation: Conversation; viewer: Viewer; className?: string }) {
    const t = useTranslations('chat')
    const format = useFormatter()
    const { data: messages, isLoading, isError } = useMessages(conversation.id)
    const send = useSendMessage(conversation.id)
    const read = useMarkRead()
    const [typed, setTyped] = useState('')
    // What went wrong with the last attempt: a picture chat-api would refuse, or a send that failed.
    const [failed, setFailed] = useState<'send' | 'image' | null>(null)
    const [image, setImage] = useState<File | null>(null)
    const [preview, setPreview] = useState('')
    const picker = useRef<HTMLInputElement>(null)
    const end = useRef<HTMLDivElement>(null)
    const count = messages?.length ?? 0
    const lastId = messages?.[count - 1]?.id

    // A new message is shown: the thread follows it, and what was unread is read.
    const { mutate: markRead } = read
    useEffect(() => {
        if (!lastId) return
        end.current?.scrollIntoView({ block: 'end' })
        markRead(conversation.id)
    }, [lastId, conversation.id, markRead])

    useEffect(() => {
        if (!image) return setPreview('')
        const url = URL.createObjectURL(image)
        setPreview(url)
        return () => URL.revokeObjectURL(url)
    }, [image])

    const attach = (file?: File) => {
        if (!file) return
        if (!imageAllowed(file)) return setFailed('image')
        setFailed(null)
        setImage(file)
    }

    const submit = (e?: FormEvent) => {
        e?.preventDefault()
        const text = draft(typed)
        if ((!text && !image) || send.isPending) return
        setFailed(null)
        const done = () => {
            setTyped('')
            setImage(null)
        }
        send.mutate({ content: text ?? '', image }, { onSuccess: done, onError: () => setFailed('send') })
    }
    const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
        }
    }
    return (
        <div className={cn('flex min-h-0 flex-col', className)}>
            <div
                role="log"
                data-track-ignore
                aria-live="polite"
                aria-label={t('messages')}
                className="flex min-h-[280px] flex-1 flex-col gap-4 overflow-y-auto bg-fill-3 px-5 py-5"
            >
                {isLoading ? <div className="sk h-12 w-2/3 rounded-2xl" /> : null}
                {isError ? <p className="m-0 text-sm text-[#B42318]">{t('loadError')}</p> : null}
                {messages && count === 0 ? (
                    // Nothing said yet: the platform's empty state (icon tile, title, text) and, for a student, the
                    // usual subjects as a first line to start from.
                    <div className="m-auto flex max-w-[440px] flex-col items-center gap-3 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-white shadow-card">
                            <Icon name="send" size={24} />
                        </span>
                        <h2 className="m-0 text-[22px] font-extrabold">{t(viewer === 'student' ? 'emptyStudentTitle' : 'emptyTeamTitle')}</h2>
                        <p className="m-0 text-[15px] leading-[1.55] text-ink-3">{t(viewer === 'student' ? 'emptyStudent' : 'emptyTeam')}</p>
                        {viewer === 'student' ? (
                            <div className="mt-1 flex flex-wrap justify-center gap-2">
                                {(['cv', 'application', 'payment'] as const).map((k) => (
                                    <button
                                        key={k}
                                        type="button"
                                        data-track-label={`chat_starter_${k}`}
                                        onClick={() => setTyped(t(`starter.${k}`))}
                                        className="h-9 cursor-pointer rounded-full border border-line-strong bg-white px-3.5 text-[13.5px] font-semibold text-ink-2 hover:border-ink hover:text-ink"
                                    >
                                        {t(`topic.${k}`)}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                ) : null}
                {byDay(messages ?? []).map((day) => (
                    <div key={day.key} className="flex flex-col gap-2.5">
                        <span className="self-center rounded-full bg-fill px-2.5 py-[3px] text-xs font-semibold text-ink-3">
                            {format.dateTime(day.at, { weekday: 'long', day: 'numeric', month: 'long' })}
                        </span>
                        {day.messages.map((m) => {
                            const mine = isMine(m, conversation, viewer)
                            return (
                                <div key={m.id} className={cn('flex max-w-[78%] flex-col gap-1', mine ? 'items-end self-end' : 'items-start self-start')}>
                                    <span className="sr-only">{mine ? t('fromMe') : t(viewer === 'student' ? 'fromTeam' : 'fromStudent')}</span>
                                    {m.image_url ? (
                                        <a href={m.image_url} target="_blank" rel="noreferrer" className="block">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={m.image_url}
                                                alt={t('image')}
                                                onLoad={() => m.id === lastId && end.current?.scrollIntoView({ block: 'end' })}
                                                className="block max-h-60 max-w-full rounded-2xl border border-line bg-white"
                                            />
                                        </a>
                                    ) : null}
                                    {m.content ? (
                                        <p
                                            dir="auto"
                                            className={cn(
                                                'm-0 whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[15px] leading-[1.45] [overflow-wrap:anywhere]',
                                                mine ? 'bg-ink text-white' : 'border border-line bg-white text-ink',
                                            )}
                                        >
                                            {m.content}
                                        </p>
                                    ) : null}
                                    <time dateTime={m.created_at} className="text-[11.5px] text-ink-3">
                                        {format.dateTime(new Date(m.created_at), { hour: '2-digit', minute: '2-digit' })}
                                    </time>
                                </div>
                            )
                        })}
                    </div>
                ))}
                <div ref={end} />
            </div>
            <form onSubmit={submit} className="flex flex-col gap-2 border-t border-line-soft bg-white p-4">
                {failed ? (
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {t(failed === 'image' ? 'imageError' : 'sendError')}
                    </p>
                ) : null}
                {preview ? (
                    <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt={image?.name ?? ''} className="h-16 w-16 rounded-xl border border-line object-cover" />
                        <button
                            type="button"
                            data-track-label="chat_remove_image"
                            onClick={() => setImage(null)}
                            className="hit h-8 cursor-pointer rounded-full border border-line-strong bg-white px-3 text-[13px] font-semibold text-ink-2"
                        >
                            {t('removeImage')}
                        </button>
                    </div>
                ) : null}
                <div className="flex items-end gap-2.5">
                    <input
                        ref={picker}
                        type="file"
                        accept={IMAGE_TYPES.join(',')}
                        hidden
                        onChange={(e) => {
                            attach(e.target.files?.[0])
                            // The same file can be picked again after it was removed.
                            e.target.value = ''
                        }}
                    />
                    <button
                        type="button"
                        data-track-label="chat_attach"
                        aria-label={t('addImage')}
                        onClick={() => picker.current?.click()}
                        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-white text-ink-2 hover:border-ink hover:text-ink"
                    >
                        <Icon name="image" size={20} />
                    </button>
                    <label className="min-w-0 flex-1">
                        <span className="sr-only">{t('write')}</span>
                        <TextArea
                            rows={2}
                            maxLength={MAX_MESSAGE}
                            value={typed}
                            onChange={(e) => setTyped(e.target.value)}
                            onKeyDown={onKey}
                            placeholder={t('write')}
                            className="resize-none"
                        />
                    </label>
                    <Button type="submit" data-track-label="chat_send" disabled={(!draft(typed) && !image) || send.isPending}>
                        {t('send')}
                    </Button>
                </div>
            </form>
        </div>
    )
}
