'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/icons'
import { track } from '@/lib/track'
import { PHOTO_ACCEPT, handoffUrl, shareOrCopy, type HandoffResult } from '@/utils/cvImport'

// DropHint is the line under the drop zone title: drag and drop wording on a computer, tap wording with the accepted
// formats on a phone (no drag there).
export function DropHint() {
    const t = useTranslations('import')
    return (
        <>
            <span className="hidden text-[15px] text-ink-3 sm:inline">
                {t.rich('dropText', { browse: (chunks) => <span className="font-semibold text-violet">{chunks}</span> })}
            </span>
            <span className="text-[15px] text-ink-3 sm:hidden">{t('dropTextTouch')}</span>
        </>
    )
}

// PhotoButton opens the phone camera (back camera, JPEG or PNG: ai-api reads pictures of a CV). Phones only.
export function PhotoButton({ onFile, busy }: { onFile: (f: File) => void; busy: boolean }) {
    const t = useTranslations('import')
    const input = useRef<HTMLInputElement>(null)
    return (
        <div className="flex flex-col gap-1.5 sm:hidden">
            <Button size="lg" variant="secondary" disabled={busy} onClick={() => input.current?.click()} data-track-label="cv_photo">
                <Icon name="image" />
                {t('takePhoto')}
            </Button>
            <span className="text-center text-[13px] text-ink-3">{t('takePhotoText')}</span>
            <input
                ref={input}
                type="file"
                accept={PHOTO_ACCEPT}
                capture="environment"
                className="hidden"
                data-testid="cv-photo-input"
                onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f) onFile(f)
                }}
            />
        </div>
    )
}

// LaptopHandoff is for a CV that sits on the computer: the phone shares (or copies) the import page link, nothing is
// stored server side. Phones only.
export function LaptopHandoff({ path }: { path: string }) {
    const t = useTranslations('import')
    const [result, setResult] = useState<HandoffResult | null>(null)
    const [url, setUrl] = useState('')
    const send = async () => {
        const link = handoffUrl(window.location.origin, path)
        setUrl(link)
        const res = await shareOrCopy(navigator, { title: t('handoffShareTitle'), text: t('handoffShareText'), url: link })
        setResult(res)
        if (res === 'shared' || res === 'copied') track('cv_import_handoff', { method: res === 'shared' ? 'share' : 'copy' })
    }
    return (
        <div className="flex flex-col gap-2 rounded-[18px] border border-line-soft bg-white p-5 sm:hidden">
            <strong className="text-[15px]">{t('handoffTitle')}</strong>
            <span className="text-sm leading-normal text-ink-3">{t('handoffText')}</span>
            <Button variant="ghost" onClick={send} className="self-start">
                <Icon name="link" />
                {t('handoffButton')}
            </Button>
            <p aria-live="polite" className="m-0 text-[13px] leading-normal text-ink-3">
                {result === 'copied' ? t('handoffCopied') : result === 'failed' ? t('handoffFailed', { url }) : ''}
            </p>
        </div>
    )
}
