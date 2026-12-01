'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { isAxiosError } from 'axios'
import { useLocale, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAddKey, useDeleteKey, useUpdateKey } from '@/hooks/useAdminIntegrations'
import { cn } from '@/lib/cn'
import type { Integration, IntegrationKey, IntegrationKeyUpdate } from '@/types/statistics'
import { keyShare, tokenProblem } from './credits'
import { apiError } from './SourcesScreen'

const pill = 'inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12.5px] font-semibold'

// Toggle turns one admin key on or off.
function Toggle({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: (on: boolean) => void }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={() => onChange(!on)}
            className={cn(
                'hit box-border flex h-[26px] w-11 flex-none cursor-pointer rounded-full border-0 p-[3px] transition-colors disabled:cursor-default disabled:opacity-60',
                on ? 'justify-end bg-ink' : 'justify-start bg-line-strong',
            )}
        >
            <span className="h-5 w-5 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)]" />
        </button>
    )
}

// KeyList shows the API keys of one provider: the ones added here (editable) and the ones of the server
// configuration (read-only, unused while an admin key is on), each with its share of the month, so the balance
// between keys is visible at a glance.
export default function KeyList({ integration }: { integration: Integration }) {
    const t = useTranslations('admin')
    const locale = useLocale()
    const toast = useToast()
    const update = useUpdateKey()
    const remove = useDeleteKey()
    const [editing, setEditing] = useState<IntegrationKey | 'new' | null>(null)
    const [removing, setRemoving] = useState<IntegrationKey | null>(null)
    const n = (v: number) => new Intl.NumberFormat(locale).format(v)
    const keys = integration.keys ?? []
    const unit = t(`unit_${integration.unit}`)
    const nameOf = (k: IntegrationKey) => k.label || t('creditsKeyUnnamed', { hint: k.hint })
    const b = (c: ReactNode) => <strong className="tabular-nums text-ink">{c}</strong>

    const toggle = (k: IntegrationKey, enabled: boolean) =>
        update.mutate(
            { provider: integration.provider, id: k.id, input: { enabled } },
            {
                onSuccess: () => toast(t(enabled ? 'creditsKeyOn' : 'creditsKeyOff', { name: nameOf(k) })),
                onError: (err) => toast(apiError(err) ?? t('creditsSaveError')),
            },
        )

    const confirmDelete = () => {
        if (!removing) return
        const name = nameOf(removing)
        remove.mutate(
            { provider: integration.provider, id: removing.id },
            {
                onSuccess: () => toast(t('creditsKeyDeleted', { name })),
                onError: (err) => toast(apiError(err) ?? t('creditsSaveError')),
                onSettled: () => setRemoving(null),
            },
        )
    }

    return (
        <div className="flex flex-col gap-2.5 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="m-0 text-[14.5px] font-extrabold">{t('creditsKeys', { count: keys.length })}</h4>
                <Button variant="secondary" size="sm" onClick={() => setEditing('new')}>
                    {t('creditsKeyAdd')}
                </Button>
            </div>
            {keys.length === 0 ? (
                <p className="m-0 text-[13px] text-ink-3">{t('creditsKeysEmpty')}</p>
            ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {keys.map((k) => {
                        const name = nameOf(k)
                        const share = keyShare(k.used, integration.used)
                        return (
                            <li key={k.id} className="flex flex-col gap-2 rounded-[14px] bg-fill px-3.5 py-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className={cn('flex min-w-0 flex-wrap items-center gap-2', !k.active && 'opacity-70')}>
                                        <strong className="min-w-0 break-words text-[14.5px]">{name}</strong>
                                        {k.label ? (
                                            <span dir="ltr" className="font-mono text-[12.5px] text-ink-3">
                                                {k.hint}
                                            </span>
                                        ) : null}
                                        <span className={cn(pill, k.source === 'admin' ? 'bg-violet-soft text-violet' : 'bg-white text-ink-3')}>
                                            {t(k.source === 'admin' ? 'creditsKeyAdmin' : 'creditsKeyEnv')}
                                        </span>
                                        {k.source === 'env' && !k.active ? (
                                            <span className={cn(pill, 'bg-warn-bg text-warn-fg')} title={t('creditsKeyShadowedNote')}>
                                                {t('creditsKeyShadowed')}
                                            </span>
                                        ) : null}
                                    </div>
                                    {k.source === 'admin' ? (
                                        <div className="flex flex-wrap items-center gap-3">
                                            <Toggle
                                                on={k.enabled}
                                                label={t('creditsKeyEnabled', { name })}
                                                disabled={update.isPending}
                                                onChange={(on) => toggle(k, on)}
                                            />
                                            <Button variant="link" size="sm" aria-label={t('creditsKeyEditLabel', { name })} onClick={() => setEditing(k)}>
                                                {t('creditsEdit')}
                                            </Button>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="text-[#B42318] hover:text-[#912018]"
                                                aria-label={t('creditsKeyDeleteLabel', { name })}
                                                onClick={() => setRemoving(k)}
                                            >
                                                {t('creditsKeyDelete')}
                                            </Button>
                                        </div>
                                    ) : null}
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label={t('creditsKeyShareLabel', { name })}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={share}
                                    className="h-2 overflow-hidden rounded-full bg-white"
                                >
                                    <div className={cn('h-full rounded-full', k.active ? 'bg-violet' : 'bg-line-strong')} style={{ width: `${share}%` }} />
                                </div>
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px] text-ink-3">
                                    <span>{t.rich('creditsKeyUsed', { used: n(k.used), unit, b })}</span>
                                    <span className="tabular-nums">{t('creditsKeyShare', { share })}</span>
                                </div>
                                {k.balance ? (
                                    <span className="text-[13px] text-ink-3">
                                        {t.rich('creditsKeyBalance', { left: n(k.balance.left), limit: n(k.balance.limit), unit, b })}
                                    </span>
                                ) : null}
                            </li>
                        )
                    })}
                </ul>
            )}
            {editing ? <KeyModal integration={integration} current={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
            <ConfirmDialog
                open={removing !== null}
                title={t('creditsKeyDeleteTitle')}
                confirmLabel={t('creditsKeyDelete')}
                busy={remove.isPending}
                onConfirm={confirmDelete}
                onClose={() => setRemoving(null)}
            >
                {removing ? t('creditsKeyDeleteBody', { name: nameOf(removing), provider: integration.label }) : null}
            </ConfirmDialog>
        </div>
    )
}

// KeyModal adds a key (label + value) or edits one: rename it, or replace its value. The value is write-only:
// when editing, the field starts empty and an empty field keeps the current value.
function KeyModal({ integration, current, onClose }: { integration: Integration; current: IntegrationKey | null; onClose: () => void }) {
    const t = useTranslations('admin')
    const toast = useToast()
    const add = useAddKey()
    const update = useUpdateKey()
    const [label, setLabel] = useState(current?.label ?? '')
    const [token, setToken] = useState('')
    const [error, setError] = useState<string | null>(null)
    const busy = add.isPending || update.isPending

    const failed = (err: unknown) =>
        setError(isAxiosError(err) && err.response?.status === 409 ? t('creditsKeyDuplicate') : (apiError(err) ?? t('creditsSaveError')))

    const submit = (e: FormEvent) => {
        e.preventDefault()
        const name = label.trim()
        const problem = tokenProblem(token)
        if (problem === 'invalid' || (problem === 'empty' && !current))
            return setError(t(problem === 'empty' ? 'creditsKeyTokenMissing' : 'creditsKeyTokenInvalid'))
        setError(null)
        const done = () => {
            toast(t(current ? 'creditsKeySaved' : 'creditsKeyAdded', { name: name || integration.label }))
            onClose()
        }
        if (!current) {
            add.mutate({ provider: integration.provider, input: { label: name, token: token.trim() } }, { onSuccess: done, onError: failed })
            return
        }
        const input: IntegrationKeyUpdate = {}
        if (name !== current.label) input.label = name
        if (problem === null) input.token = token.trim()
        if (Object.keys(input).length === 0) return onClose()
        update.mutate({ provider: integration.provider, id: current.id, input }, { onSuccess: done, onError: failed })
    }

    return (
        <Modal
            open
            onClose={onClose}
            title={current ? t('creditsKeyEditTitle', { name: current.label || current.hint }) : t('creditsKeyAddTitle', { name: integration.label })}
            width={520}
        >
            <form onSubmit={submit} className="flex flex-col gap-4">
                <Field
                    label={t('creditsKeyLabel')}
                    maxLength={60}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder={t('creditsKeyLabelHint')}
                />
                <Field
                    label={current ? t('creditsKeyTokenReplace') : t('creditsKeyToken')}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    required={!current}
                    maxLength={512}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder={current ? current.hint : t('creditsKeyTokenPlaceholder')}
                />
                <p className="m-0 text-[13px] text-ink-3">{t(current ? 'creditsKeyTokenKeep' : 'creditsKeyTokenNote')}</p>
                {error ? (
                    <p role="alert" className="m-0 text-sm text-[#B42318]">
                        {error}
                    </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={busy}>
                        {current ? t('creditsSave') : t('creditsKeyAdd')}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}
