'use client'

import { useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useSessionContext } from '@/components/auth/AuthProvider'
import { CloseButton } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/icons'
import { NotificationsContext } from '@/context/NotificationsContext'
import { useSupport } from '@/hooks/useChat'
import { Thread } from './Thread'
import { useLiveChat } from './useLiveChat'

// SupportLauncher is the floating « Aide » button of the student pages: the conversation with the team opens over
// the page, so the student never leaves what they were doing. /support already is that conversation.
export default function SupportLauncher() {
    const pathname = usePathname()
    const role = useSessionContext().user?.role
    if (role !== 'candidate' || pathname === '/support') return null
    // A move to another page closes the panel.
    return <Launcher key={pathname} />
}

function Launcher() {
    const t = useTranslations('chat')
    const { chatUnread } = useContext(NotificationsContext)
    const [open, setOpen] = useState(false)
    const button = useRef<HTMLButtonElement>(null)

    const close = () => {
        setOpen(false)
        button.current?.focus()
    }
    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            setOpen(false)
            button.current?.focus()
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [open])

    const label = open ? t('closeHelp') : t('openHelp')
    return (
        <>
            {open ? <Panel onClose={close} /> : null}
            <button
                ref={button}
                type="button"
                aria-expanded={open}
                aria-label={!open && chatUnread > 0 ? `${label} (${t('unread', { count: chatUnread })})` : label}
                onClick={() => setOpen(!open)}
                data-track={open ? undefined : 'support_open'}
                data-track-label={open ? 'support_close' : undefined}
                className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] end-4 z-30 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-ink bg-ink text-white shadow-card lg:bottom-6 lg:end-6"
            >
                <Icon name={open ? 'chevron' : 'chat'} size={24} />
                {!open && chatUnread > 0 ? (
                    <span
                        aria-hidden="true"
                        className="absolute -end-1 -top-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border-[1.5px] border-ink bg-lime px-1 text-[11px] font-bold text-ink"
                    >
                        {chatUnread > 9 ? '9+' : chatUnread}
                    </span>
                ) : null}
            </button>
        </>
    )
}

// Panel is mounted only while open: reading the conversation creates it the first time.
function Panel({ onClose }: { onClose: () => void }) {
    const t = useTranslations('chat')
    const { data: conversation, isLoading, isError } = useSupport()
    useLiveChat(conversation ? [conversation.id] : [])
    return (
        <div
            role="dialog"
            aria-label={t('helpTitle')}
            className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-white pb-[env(safe-area-inset-bottom)] sm:inset-auto sm:bottom-[calc(156px+env(safe-area-inset-bottom))] sm:end-4 sm:h-[560px] sm:max-h-[calc(100dvh-172px)] sm:w-[380px] sm:rounded-[22px] sm:border-[1.5px] sm:border-ink sm:pb-0 sm:shadow-card lg:bottom-[92px] lg:end-6 lg:max-h-[calc(100dvh-108px)]"
        >
            <div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-3">
                <h2 className="m-0 text-lg font-extrabold">{t('helpTitle')}</h2>
                <CloseButton onClick={onClose} />
            </div>
            {isLoading ? <div className="sk m-5 h-40 rounded-2xl" /> : null}
            {isError ? (
                <p role="alert" className="m-0 p-5 text-sm text-[#B42318]">
                    {t('helpError')}
                </p>
            ) : null}
            {conversation ? <Thread conversation={conversation} viewer="student" className="flex-1" /> : null}
        </div>
    )
}
