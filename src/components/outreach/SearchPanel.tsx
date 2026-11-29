'use client'

import { useState, type KeyboardEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { LockMark } from '@/components/billing/Lock'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { Icon } from '@/components/ui/icons'
import { Select } from '@/components/ui/Select'
import { cn } from '@/lib/cn'
import type { Resume } from '@/types/resume'
import type { RecruiterSearchInput } from '@/types/recruiter'
import {
    addGoalIdea,
    addKeyword,
    buildSearch,
    CITY_MAX,
    CONTACTS_DEFAULT,
    CONTACTS_MAX,
    contactsMax,
    CONTRACTS,
    COUNTRIES,
    countryName,
    GOAL_MAX,
    KEYWORD_IDEAS,
    KEYWORD_MAX,
    KEYWORDS_MAX,
    TN_CITIES,
    type Contract,
} from './outreach'

const label = 'flex min-w-0 flex-col gap-1.5 text-[13.5px] font-medium text-ink-2'
const chip = 'hit inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-[13px] font-medium'
const idea =
    'hit inline-flex h-8 max-w-full cursor-pointer items-center rounded-full border border-dashed border-line-strong bg-white px-3 text-[12.5px] font-normal text-ink-2'

// SearchPanel is the radar's search: the CV (its skills are searched too), what the student wants (goal, contract,
// keywords, with ideas in one click), the country and city, and how many people to find (at most the contacts left
// today: each person found takes one). email-api finds the companies and the people.
export default function SearchPanel({
    resumes,
    resumeId,
    onResume,
    goal,
    onGoal,
    remaining = null,
    busy,
    disabled,
    locked = false,
    onLocked,
    onSearch,
}: {
    resumes: Pick<Resume, 'id' | 'title'>[]
    resumeId: string
    onResume: (id: string) => void
    goal: string
    onGoal: (goal: string) => void
    // remaining: contacts left today (null: no daily limit).
    remaining?: number | null
    busy: boolean
    disabled: boolean
    // locked: the plan does not open the radar; the button opens the subscription offer (onLocked).
    locked?: boolean
    onLocked?: () => void
    onSearch: (input: RecruiterSearchInput) => void
}) {
    const t = useTranslations('outreach.search')
    const locale = useLocale()
    const [contract, setContract] = useState<Contract | ''>('pfe')
    const [keywords, setKeywords] = useState<string[]>([])
    const [typed, setTyped] = useState('')
    const [country, setCountry] = useState<string>('TN')
    const [city, setCity] = useState('')
    const [contacts, setContacts] = useState(CONTACTS_DEFAULT)
    const most = contactsMax(remaining)
    const asked = Math.min(contacts, most)
    const goalIdeas = (t.raw('goalIdeas') as string[]).filter((g) => !goal.toLowerCase().includes(g.toLowerCase()))
    const keywordIdeas = KEYWORD_IDEAS.filter((k) => !keywords.some((x) => x.toLowerCase() === k.toLowerCase()))

    const take = () => {
        setKeywords((k) => addKeyword(k, typed))
        setTyped('')
    }
    const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            take()
        } else if (e.key === 'Backspace' && !typed && keywords.length) {
            setKeywords((k) => k.slice(0, -1))
        }
    }
    const input = buildSearch({ resumeId, goal, contract, keywords: addKeyword(keywords, typed), country, city, contacts, remaining })

    return (
        <form
            aria-label={t('title')}
            className="flex flex-col gap-4 rounded-[20px] border border-ink bg-white p-4 shadow-card sm:p-5"
            onSubmit={(e) => {
                e.preventDefault()
                if (locked) return onLocked?.()
                if (!input || busy || disabled) return
                if (typed.trim()) take()
                onSearch(input)
            }}
        >
            <h2 className="m-0 flex items-center gap-2 text-lg font-bold">
                <Icon name="radar" /> {t('title')}
            </h2>

            <label className={label}>
                {t('resume')}
                <Select className={inputClass} value={resumeId} required onChange={(e) => onResume(e.target.value)}>
                    {resumes.length ? null : <option value="">{t('noResume')}</option>}
                    {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                            {r.title}
                        </option>
                    ))}
                </Select>
            </label>

            <label className={label}>
                {t('goal')}
                <textarea
                    className={cn(inputClass, 'h-auto min-h-[88px] resize-y py-2.5')}
                    dir="auto"
                    rows={3}
                    maxLength={GOAL_MAX}
                    placeholder={t('goalPlaceholder')}
                    value={goal}
                    onChange={(e) => onGoal(e.target.value)}
                />
                <span className="self-end text-[11.5px] font-normal text-ink-4" aria-hidden="true">
                    {goal.length}/{GOAL_MAX}
                </span>
            </label>
            {goalIdeas.length ? (
                <div className="-mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={t('ideas')}>
                    {goalIdeas.slice(0, 6).map((g) => (
                        <button
                            key={g}
                            type="button"
                            dir="auto"
                            className={idea}
                            aria-label={t('addIdea', { idea: g })}
                            onClick={() => onGoal(addGoalIdea(goal, g))}
                        >
                            + {g}
                        </button>
                    ))}
                </div>
            ) : null}

            <div className={label}>
                <span id="radar-contract">{t('contract')}</span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="radar-contract">
                    {CONTRACTS.map((c) => (
                        <button
                            key={c}
                            type="button"
                            aria-pressed={contract === c}
                            onClick={() => setContract(contract === c ? '' : c)}
                            className={cn(chip, contract === c ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white text-ink-2')}
                        >
                            {t(`contracts.${c}`)}
                        </button>
                    ))}
                </div>
            </div>

            <div className={label}>
                <span id="radar-keywords">{t('keywords')}</span>
                <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-[10px] border border-line-strong bg-white p-1.5 focus-within:border-ink">
                    {keywords.map((k) => (
                        <span
                            key={k}
                            className="inline-flex h-8 min-w-0 max-w-full items-center gap-1 rounded-full bg-violet-soft ps-3 pe-1 text-[13px] text-violet"
                        >
                            <span className="truncate">{k}</span>
                            <button
                                type="button"
                                aria-label={t('removeKeyword', { keyword: k })}
                                onClick={() => setKeywords((all) => all.filter((x) => x !== k))}
                                className="hit flex h-6 w-6 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-violet"
                            >
                                ×
                            </button>
                        </span>
                    ))}
                    {keywords.length < KEYWORDS_MAX ? (
                        <input
                            aria-labelledby="radar-keywords"
                            dir="auto"
                            maxLength={KEYWORD_MAX}
                            className="h-8 min-w-[120px] flex-1 border-0 bg-transparent px-1.5 text-[15px] outline-none"
                            placeholder={keywords.length ? '' : t('keywordsPlaceholder')}
                            value={typed}
                            onChange={(e) => setTyped(e.target.value)}
                            onKeyDown={onKey}
                            onBlur={take}
                        />
                    ) : null}
                </div>
                <span className="text-[12px] font-normal text-ink-3">{t('keywordsHint', { max: KEYWORDS_MAX })}</span>
                {keywords.length < KEYWORDS_MAX && keywordIdeas.length ? (
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('ideas')}>
                        {keywordIdeas.slice(0, 12).map((k) => (
                            <button
                                key={k}
                                type="button"
                                className={idea}
                                aria-label={t('addIdea', { idea: k })}
                                onClick={() => setKeywords((all) => addKeyword(all, k))}
                            >
                                + {k}
                            </button>
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <label className={label}>
                    {t('country')}
                    <Select className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)}>
                        {COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                                {countryName(c, locale)}
                            </option>
                        ))}
                    </Select>
                </label>
                <label className={label}>
                    {t('city')}
                    <input
                        className={inputClass}
                        dir="auto"
                        maxLength={CITY_MAX}
                        list={country === 'TN' ? 'radar-cities' : undefined}
                        placeholder={t('cityPlaceholder')}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                    />
                    <datalist id="radar-cities">
                        {TN_CITIES.map((c) => (
                            <option key={c} value={c} />
                        ))}
                    </datalist>
                </label>
                <label className={label}>
                    {t('contacts')}
                    <Select className={inputClass} value={asked} onChange={(e) => setContacts(Number(e.target.value))}>
                        {Array.from({ length: most }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                                {t('contactsCount', { count: n })}
                            </option>
                        ))}
                    </Select>
                    {remaining != null && remaining > 0 && remaining < CONTACTS_MAX ? (
                        <span className="text-[12px] font-normal text-ink-3">{t('contactsLeft', { left: remaining })}</span>
                    ) : null}
                </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" className="flex-[1_1_200px] sm:flex-none" disabled={!locked && (!input || busy || disabled)}>
                    {locked ? <LockMark /> : <Icon name="radar" />} {busy ? t('searching') : t('find')}
                </Button>
                {!resumeId ? <span className="text-[12.5px] text-ink-3">{t('needResume')}</span> : null}
            </div>
        </form>
    )
}
