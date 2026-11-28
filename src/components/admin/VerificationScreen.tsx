'use client'

import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { useFormatter, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { useAddVerificationExemption, useRemoveVerificationExemption, useVerificationExemptions } from '@/hooks/useVerificationExemptions'
import { apiError } from './SourcesScreen'

// exemptDomain tidies what the team typed (« @IIT.ens.tn » -> « iit.ens.tn »), as account-api does.
export const exemptDomain = (raw: string) => raw.trim().replace(/^@+/, '').toLowerCase()

// exemptionError names the message for a refused domain: a key of `admin`, or account-api's own text.
export const exemptionError = (err: unknown): { key: 'exInvalid' | 'exDuplicate' | 'stateError' } | { text: string } => {
    const status = isAxiosError(err) ? err.response?.status : undefined
    if (status === 400) return { key: 'exInvalid' }
    if (status === 409) return { key: 'exDuplicate' }
    const text = apiError(err)
    return text ? { text } : { key: 'stateError' }
}

// VerificationScreen is « Vérification »: the email domains whose sign-ups skip the emailed code. Such accounts
// are not marked verified, so they get no student discount.
export default function VerificationScreen() {
    const t = useTranslations('admin')
    const format = useFormatter()
    const toast = useToast()
    const { data, isLoading, isError, refetch } = useVerificationExemptions()
    const add = useAddVerificationExemption()
    const remove = useRemoveVerificationExemption()
    const [error, setError] = useState('')
    const [removing, setRemoving] = useState<string | null>(null)
    const message = (err: unknown) => {
        const e = exemptionError(err)
        return 'key' in e ? t(e.key) : e.text
    }

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const form = e.currentTarget
        const domain = exemptDomain(String(new FormData(form).get('domain') ?? ''))
        if (!domain) return setError(t('exInvalid'))
        setError('')
        add.mutate(domain, {
            onSuccess: () => {
                toast(t('exAdded'))
                form.reset()
            },
            onError: (err) => setError(message(err)),
        })
    }
    const confirmRemove = () => {
        if (!removing) return
        remove.mutate(removing, {
            onSuccess: () => {
                toast(t('exRemoved'))
                setRemoving(null)
            },
            onError: (err) => {
                toast(message(err))
                setRemoving(null)
            },
        })
    }
    return (
        <div className="mx-auto flex max-w-[1376px] flex-col gap-6 px-8 pb-16 pt-6 md:px-[60px]">
            <div className="flex flex-col gap-2">
                <h1 className="m-0 font-display text-[40px] font-extrabold leading-[1.05] tracking-tightish">{t('exTitle')}</h1>
                <p className="m-0 max-w-[760px] text-base leading-[1.55] text-ink-3">{t('exSubtitle')}</p>
            </div>
            <section aria-labelledby="exemptions-h" className="flex flex-col gap-2 rounded-[22px] border-[1.5px] border-ink bg-white p-5 shadow-card">
                <h2 id="exemptions-h" className="m-0 text-xl font-extrabold">
                    {data ? t('exCount', { count: data.length }) : t('exTitle')}
                </h2>
                <form onSubmit={submit} className="flex flex-wrap items-end gap-3 pb-2" noValidate>
                    <div className="min-w-0 flex-[1_1_260px]">
                        <Field name="domain" label={t('exDomain')} placeholder={t('exPlaceholder')} dir="ltr" autoCapitalize="none" spellCheck={false} />
                    </div>
                    <Button type="submit" disabled={add.isPending}>
                        {t('exAdd')}
                    </Button>
                </form>
                {error ? (
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {error}
                    </p>
                ) : null}
                {isError ? (
                    <div className="flex flex-wrap items-center gap-3 py-4">
                        <p role="alert" className="m-0 text-sm text-[#B42318]">
                            {t('exError')}
                        </p>
                        <Button variant="secondary" size="sm" onClick={() => refetch()}>
                            {t('schRetry')}
                        </Button>
                    </div>
                ) : null}
                <ul aria-busy={isLoading} className="m-0 flex list-none flex-col p-0">
                    {isLoading ? <li className="sk my-2 h-14 rounded-lg" /> : null}
                    {data?.map((x) => (
                        <li key={x.domain} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line-soft py-3.5 first:border-t-0">
                            <span dir="ltr" className="min-w-0 flex-[1_1_240px] truncate font-mono text-[13.5px] font-bold">
                                @{x.domain}
                            </span>
                            <span className="flex-none text-[13.5px] text-ink-3">
                                {format.dateTime(new Date(x.created_at), { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="text-[#B42318] hover:text-[#912018]"
                                aria-label={t('exRemoveNamed', { domain: x.domain })}
                                onClick={() => setRemoving(x.domain)}
                            >
                                {t('exRemove')}
                            </Button>
                        </li>
                    ))}
                </ul>
                {data && data.length === 0 ? <p className="m-0 py-4 text-sm text-ink-3">{t('exEmpty')}</p> : null}
            </section>
            <ConfirmDialog
                open={!!removing}
                title={t('exRemoveTitle')}
                confirmLabel={t('exRemove')}
                busy={remove.isPending}
                onConfirm={confirmRemove}
                onClose={() => setRemoving(null)}
            >
                {removing ? t('exRemoveConfirm', { domain: removing }) : ''}
            </ConfirmDialog>
        </div>
    )
}
