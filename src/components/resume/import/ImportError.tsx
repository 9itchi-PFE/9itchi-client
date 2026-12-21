'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/icons'
import { track } from '@/lib/track'
import { cvFileFormat, importFailure } from '@/utils/cvImport'
import FileBadge from './FileBadge'
import { PhotoButton } from './PhoneImport'

// ImportError is ErrCVImport: the file that failed, why (parseError, resume-api's reason, never shown as is), and the
// ways on. Writing a CV from a blank page is part of the subscription, so without one onBlank is left out. An unreadable
// PDF offers the phone camera (onPhoto); a temporary problem offers onAgain (the same file sent again) when it is kept.
// An unknown reason keeps the generic usual reasons, with the hint that the AI providers may have been rate-limited.
export default function ImportError({
    fileName,
    parseError,
    onRetry,
    onAgain,
    onBlank,
    onPhoto,
}: {
    fileName: string
    parseError?: string
    onRetry: () => void
    onAgain?: () => void
    onBlank?: () => void
    onPhoto?: (f: File) => void
}) {
    const t = useTranslations('import')
    const format = cvFileFormat(fileName)
    const { reason, key } = importFailure(parseError, format)
    useEffect(() => {
        track('cv_import_failed', { reason })
    }, [reason])
    const generic = reason === 'unknown' || reason === 'rejected'
    const reasons: [IconName, string, string][] = [
        ['file', t('errBlurryTitle'), t('errBlurryText')],
        ['lock', t('errPasswordTitle'), t('errPasswordText')],
        ['history', t('errSizeTitle'), t('errSizeText')],
    ]
    return (
        <div className="mx-auto flex w-full max-w-[656px] flex-col gap-5 rounded-3xl border-[1.5px] border-ink bg-white p-8 shadow-card" role="alert">
            {fileName ? (
                <div className="flex items-center gap-3 rounded-[14px] border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-3">
                    <FileBadge name={fileName} />
                    <div className="flex flex-col">
                        <strong className="text-[15px]">{fileName}</strong>
                        <span className="text-[13.5px] text-[#B42318]">{t('errFile')}</span>
                    </div>
                </div>
            ) : null}
            <h1 className="m-0 text-[30px] font-extrabold">{t('errTitle')}</h1>
            <p className="m-0 text-[15.5px] leading-[1.6] text-ink-3">{t(key)}</p>
            {reason === 'unknown' ? (
                <p className="m-0 flex items-start gap-2.5 rounded-[14px] bg-fill px-3.5 py-3 text-[14.5px] leading-[1.5]">
                    <Icon name="history" size={15} />
                    {t('errBusy')}
                </p>
            ) : null}
            {generic && format === 'word' ? (
                <p className="m-0 flex items-start gap-2.5 rounded-[14px] bg-fill px-3.5 py-3 text-[14.5px] leading-[1.5]">
                    <Icon name="file" size={15} />
                    {t('errWordHint')}
                </p>
            ) : null}
            {generic ? (
                <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                    {reasons.map(([icon, title, text]) => (
                        <li key={title} className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 flex-none items-center justify-center rounded-[9px] bg-fill">
                                <Icon name={icon} size={15} />
                            </span>
                            <span className="flex flex-col gap-0.5">
                                <strong className="text-[14.5px]">{title}</strong>
                                <span className="text-[13.5px] text-ink-3">{text}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            ) : null}
            {reason === 'unreadable_text' && onPhoto ? <PhotoButton onFile={onPhoto} busy={false} /> : null}
            <div className="flex flex-wrap gap-2.5">
                <Button size="lg" onClick={reason === 'temporary' && onAgain ? onAgain : onRetry}>
                    {reason === 'temporary' ? t('errRetryNow') : t('errRetry')}
                </Button>
                {onBlank ? (
                    <Button size="lg" variant="secondary" onClick={onBlank}>
                        {t('blankTitle')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}
