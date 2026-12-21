'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useQueries, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { LockMark, useLock } from '@/components/billing/Lock'
import { Button, ButtonLink } from '@/components/ui/Button'
import Paywall from '@/components/outreach/Paywall'
import { PageSpinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/ui/Toast'
import { resumeKeys, useAtsCheck, useResume } from '@/hooks/useResumes'
import { cn } from '@/lib/cn'
import ResumeService from '@/services/ResumeService'
import { quotaReason } from '@/utils/quota'
import { normalize, type Finding, type ResumeContent, type RuleGroup, type RuleResult } from '@/types/resume'
import { fileBase } from '../editor/fileBase'
import { warningKeys } from './rewriteWarnings'
import { GOALS, usableSuggestions } from './usableSuggestion'
import { avoidOf, IN_PLACE_RULES, otherLines, pickVaried } from './variety'
import { lineLanguage } from './lineLanguage'
import { itemOfPath, sectionOfPath } from '../editor/sections'

const GROUPS: (RuleGroup | 'all')[] = ['all', 'contact', 'summary', 'experience', 'education', 'skills', 'layout', 'file']
const WITH_EXAMPLE = new Set(['number_style', 'no_skill_ratings'])
// seenFixes counts the points to correct in the groups the plan shows.
export const seenFixes = (rules: { status: string }[]) => rules.filter((r) => r.status === 'fix').length

const BULLET_RULES = new Set(['action_verbs', 'quantified_results', 'short_bullets', 'no_first_person', 'number_style'])

// setAt writes text at a JSON path such as experience[0].description[1] or summary.
function setAt(c: ResumeContent, where: string, text: string): ResumeContent | null {
    const m = where.match(/^(experience|projects)\[(\d+)\]\.description\[(\d+)\]$/)
    if (m) {
        const list = [...(c[m[1] as 'experience' | 'projects'] ?? [])]
        const i = Number(m[2])
        const j = Number(m[3])
        if (!list[i]) return null
        list[i] = { ...list[i], description: list[i].description.map((d, k) => (k === j ? text : d)) }
        return { ...c, [m[1]]: list }
    }
    if (where === 'summary') return { ...c, summary: text }
    return null
}

export default function CvCheck({ id }: { id: string }) {
    const t = useTranslations('check')
    const tc = useTranslations('common')
    const th = useTranslations('header')
    const resume = useResume(id)
    // Without the CV section in the plan the check is not run: the subscription offer shows instead.
    const sectionLock = useLock('app_resumes')
    const check = useAtsCheck(id, !sectionLock.loading && !sectionLock.locked)
    const [group, setGroup] = useState<RuleGroup | 'all'>('all')
    const [onlyFix, setOnlyFix] = useState(true)

    const rules = useMemo(() => check.data?.rules ?? [], [check.data])
    const counts = useMemo(() => {
        const m = new Map<string, number>()
        for (const r of rules) if (r.status === 'fix') m.set(r.group, (m.get(r.group) ?? 0) + 1)
        return m
    }, [rules])
    if (sectionLock.locked && !check.data) {
        return (
            <div className="mx-auto w-full max-w-[720px] px-4 py-16 sm:px-8">
                <Paywall reason="plan" what="action" />
            </div>
        )
    }
    if (!resume.data || !check.data) {
        if (check.isError || resume.isError) return <p className="mx-auto max-w-[1320px] px-4 sm:px-8 py-16 text-ink-3">{tc('error')}</p>
        return <PageSpinner label={tc('loading')} />
    }
    const { passed, total, to_fix } = check.data
    const locked = new Set<RuleGroup>(check.data.locked_groups ?? [])
    const seen = seenFixes(rules)
    const hidden = Math.max(0, to_fix - seen)
    const shown = rules.filter((r) => r.status !== 'locked' && (group === 'all' || r.group === group) && (!onlyFix || r.status !== 'ok'))
    const lockedHere = group === 'all' ? locked.size > 0 : locked.has(group)
    const content = normalize(resume.data.content)

    return (
        <div className="mx-auto box-border flex w-full max-w-[1320px] flex-col gap-[22px] px-4 sm:px-8 pb-16 pt-6">
            <nav aria-label={t('breadcrumbLabel')} className="flex items-center gap-2 text-sm text-ink-3">
                <Link href={`/resumes/${id}`} className="hit">
                    {th('cv')}
                </Link>
                <span aria-hidden>/</span>
                <span className="text-ink">{t('breadcrumb')}</span>
            </nav>
            <div className="flex flex-wrap items-start gap-7">
                <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
                    <div className="flex flex-col gap-3.5 rounded-[14px] border-[1.5px] border-ink bg-white p-[22px] shadow-card">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-ink-3">{t('eyebrow')}</span>
                        <div className="flex items-baseline gap-2">
                            <span className="font-display text-[52px] font-extrabold leading-none">{passed}</span>
                            <span className="text-lg font-semibold text-ink-3">{t('rulesOf', { total })}</span>
                        </div>
                        <div className="flex gap-[3px]" aria-hidden>
                            {rules.map((r) => (
                                <span
                                    key={r.id}
                                    className="h-2 flex-1 rounded-sm"
                                    style={{ background: r.status === 'locked' ? '#D0D5DD' : r.status === 'fix' ? '#F7B27A' : '#9DB82A' }}
                                />
                            ))}
                        </div>
                        <p className="m-0 text-sm leading-[1.55] text-ink-2">{to_fix ? t('verdictFix', { count: to_fix }) : t('verdictDone')}</p>
                        <ButtonLink href={`/resumes/${id}`} data-track-label="cv_check_back" className="h-11 rounded-[10px]">
                            {t('back')}
                        </ButtonLink>
                    </div>
                    <nav aria-label={t('groupsLabel')} className="flex flex-col rounded-[18px] border border-line-soft bg-white p-2">
                        {GROUPS.map((g) => {
                            const n = g === 'all' ? seen : (counts.get(g) ?? 0)
                            const on = g === group
                            const closed = g !== 'all' && locked.has(g)
                            return (
                                <button
                                    key={g}
                                    type="button"
                                    aria-pressed={on}
                                    data-track-label={`cv_check_group_${g}`}
                                    onClick={() => setGroup(g)}
                                    className={cn(
                                        'flex h-10 cursor-pointer items-center justify-between rounded-lg border-0 px-3 text-start text-sm',
                                        on ? 'bg-fill font-semibold' : 'bg-transparent font-medium hover:bg-fill-3',
                                    )}
                                >
                                    <span>{t(`groups.${g}`)}</span>
                                    {closed ? (
                                        <span className="rounded-full bg-fill px-2 py-0.5 text-[11.5px] font-semibold text-ink-3">{t('lockedTag')}</span>
                                    ) : (
                                        <span className={cn('text-xs font-semibold', n ? 'text-warn-fg' : 'text-ok-fg')}>
                                            {n ? t('groupCount', { count: n }) : '✓'}
                                        </span>
                                    )}
                                </button>
                            )
                        })}
                    </nav>
                    <div className="flex flex-col gap-2 rounded-[18px] border border-line-soft bg-white p-4 text-[13.5px] leading-[1.55] text-ink-2">
                        <strong className="text-sm text-ink">{t('whyTitle')}</strong>
                        {t('whyText')}
                    </div>
                </aside>

                <section aria-label={t('rulesLabel')} className="flex min-w-0 flex-[999_1_640px] flex-col gap-3.5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div className="flex flex-col gap-1">
                            <h1 className="m-0 text-[30px] sm:text-[40px] font-extrabold leading-[1.08]">
                                {onlyFix ? t('titleFix', { count: seen }) : t('titleAll')}
                            </h1>
                            <p className="m-0 text-[15px] text-ink-3">{onlyFix ? t('subtitleFix') : t('subtitleAll')}</p>
                        </div>
                        <div role="group" aria-label={t('filterLabel')} className="flex overflow-hidden rounded-lg border border-line-strong bg-white">
                            {[true, false].map((v) => (
                                <button
                                    key={String(v)}
                                    type="button"
                                    aria-pressed={onlyFix === v}
                                    data-track-label={v ? 'cv_check_filter_fix' : 'cv_check_filter_all'}
                                    onClick={() => setOnlyFix(v)}
                                    className={cn(
                                        'h-9 cursor-pointer border-0 px-3.5 text-sm font-medium',
                                        onlyFix === v ? 'bg-violet-soft text-violet-hover' : 'bg-white text-ink-2',
                                    )}
                                >
                                    {v ? t('showFix') : t('showAll')}
                                </button>
                            ))}
                        </div>
                    </div>
                    {shown.map((r) => (
                        <RuleCard key={r.id} rule={r} resumeId={id} content={content} language={resume.data.language} title={resume.data.title} />
                    ))}
                    {lockedHere ? (
                        <article className="flex flex-col gap-3 rounded-xl border border-dashed border-line-strong bg-white p-[18px]">
                            <strong className="text-base">
                                {group === 'all' ? t('lockedTitle', { count: locked.size }) : t('lockedTitleOne', { group: t(`groups.${group}`) })}
                            </strong>
                            {group === 'all' ? (
                                <p className="m-0 text-[14.5px] leading-[1.55] text-ink-2">
                                    {GROUPS.filter((g): g is RuleGroup => g !== 'all' && locked.has(g))
                                        .map((g) => t(`groups.${g}`))
                                        .join(' · ')}
                                </p>
                            ) : null}
                            <p className="m-0 text-[14.5px] leading-[1.55] text-ink-3">{hidden ? t('lockedText', { count: hidden }) : t('lockedTextNone')}</p>
                            <ButtonLink href="/settings/billing" className="self-start">
                                {t('lockedButton')}
                            </ButtonLink>
                        </article>
                    ) : null}
                </section>
            </div>
        </div>
    )
}

type Lang = 'fr' | 'en' | 'ar'
const langOf = (language: string | null): Lang => (language === 'en' || language === 'ar' ? language : 'fr')
const findingKey = (f: Finding) => `${f.where ?? ''}|${f.was ?? ''}`
const REWRITE_USAGE = ['rewrite-usage']
// AT_ONCE is how many proposals "suggest all" asks at the same time; the next line starts as soon as one answers.
const AT_ONCE = 5
// atOnce: quantified_results asks one line at a time, so each request sees the measures already proposed for the
// lines before it (avoid_measures) and a CV of 30 bullets does not get "[NOMBRE] %" on every line.
const atOnce = (rule: RuleResult) => (rule.id === 'quantified_results' ? 1 : AT_ONCE)
type RewriteUsage = { limit: number | null; used: number }

// aiKind tells whether the AI can rewrite an offending line: a bullet of an experience or a project, or the summary.
function aiKind(rule: RuleResult, f: Finding): 'bullet' | 'summary' | null {
    if (rule.status !== 'fix' || !f.was) return null
    if (BULLET_RULES.has(rule.id) && !!f.where && f.where !== 'summary') return 'bullet'
    if ((rule.id === 'summary' || rule.id === 'no_first_person') && f.where === 'summary') return 'summary'
    return null
}

// rewriteQuery is the AI proposal for one line, shared by the line's box and the rule's "suggest all": each answer
// counts against the plan (resume-api gives back one already made without counting it) and updates the usage shown.
// Numbers the AI cannot know stay as [NOMBRE].
function rewriteQuery(qc: QueryClient, resumeId: string, rule: RuleResult, f: Finding, lang: Lang, enabled: boolean) {
    const kind = aiKind(rule, f)
    return {
        queryKey: ['rewrite', resumeId, rule.id, f.where, f.was],
        queryFn: async () => {
            // What the CV's other lines (or the proposals already received for them) open with and measure: sent so the
            // AI varies, then used to pick among its proposals.
            const proposals = new Map<string, string>()
            for (const [key, data] of qc.getQueriesData<{ text: string }>({ queryKey: ['rewrite', resumeId] })) {
                if (data?.text && typeof key[3] === 'string') proposals.set(key[3], data.text)
            }
            const cv = qc.getQueryData<{ content: unknown }>(resumeKeys.one(resumeId))
            const others = kind === 'bullet' ? otherLines(cv ? normalize(cv.content as ResumeContent) : undefined, proposals, f.where ?? '') : []
            try {
                const { suggestions, warnings, limit, used } = (
                    await ResumeService.rewrite(resumeId, {
                        section: kind === 'summary' ? 'summary' : 'bullet',
                        text: f.was ?? '',
                        // The line's own language: a CV set to French may hold English lines.
                        language: lineLanguage(f.was ?? '', lang),
                        ...(GOALS[rule.id] ? { goal: GOALS[rule.id] } : {}),
                        ...(others.length ? avoidOf(others) : {}),
                    })
                ).data
                // Answers running side by side may come back out of order: the count only grows.
                qc.setQueryData<RewriteUsage>(REWRITE_USAGE, (old) => ({ limit, used: Math.max(used, old?.used ?? 0) }))
                const options = usableSuggestions(suggestions, f.was ?? '', rule.id, f.where)
                return {
                    text: pickVaried(options, others, IN_PLACE_RULES.has(rule.id) ? (f.was ?? '') : undefined),
                    warnings: warningKeys(warnings),
                }
            } catch (e) {
                if (quotaReason(e)) qc.invalidateQueries({ queryKey: REWRITE_USAGE })
                throw e
            }
        },
        enabled: enabled && !!kind,
        staleTime: Infinity,
        retry: false,
    }
}

type CardProps = { rule: RuleResult; resumeId: string; content: ResumeContent; language: string | null; title: string }

function RuleCard({ rule, resumeId, content, language, title }: CardProps) {
    const t = useTranslations('check')
    // Every offending line is listed at once (older deploys send only the first one, as where/was).
    const findings: Finding[] = rule.status !== 'fix' ? [] : rule.findings?.length ? rule.findings : [{ where: rule.where, was: rule.was, now: rule.now }]
    const tone = rule.status === 'ok' ? 'bg-ok-bg text-ok-fg' : rule.status === 'fix' ? 'bg-warn-bg text-warn-fg' : 'bg-violet-soft text-violet-hover'
    const mark = rule.status === 'ok' ? '✓' : rule.status === 'fix' ? '!' : 'i'

    // With several lines the AI can fix, the rule offers to ask for all of them within what the plan has left, then
    // to apply every proposal at once (one version, one save).
    const qc = useQueryClient()
    const toast = useToast()
    const lock = useLock('app_resumes')
    // queue holds the lines "suggest all" asked for, in order; only AT_ONCE of them are in flight at a time.
    const [queue, setQueue] = useState<string[]>([])
    const [busy, setBusy] = useState(false)
    const lang = langOf(language)
    const aiFindings = findings.filter((f) => aiKind(rule, f))
    const many = aiFindings.length > 1
    const usage = useQuery({
        queryKey: REWRITE_USAGE,
        queryFn: async (): Promise<RewriteUsage> => (await ResumeService.rewriteUsage()).data,
        enabled: many && !lock.loading && !lock.locked,
        staleTime: 60_000,
    })
    // The window is read from the cache: every answer re-renders the card through its query, which opens the next line.
    const stateOf = (f: Finding) => qc.getQueryState(['rewrite', resumeId, rule.id, f.where, f.was])
    const settled = (f: Finding) => (stateOf(f)?.status ?? 'pending') !== 'pending'
    const queued = new Set(queue)
    const waiting = aiFindings.filter((f) => queued.has(findingKey(f)) && !settled(f))
    // A month used up mid-way stops the queue: the lines not started keep their own button.
    const stopped = aiFindings.some((f) => queued.has(findingKey(f)) && quotaReason(stateOf(f)?.error) === 'used')
    const active = new Set((stopped ? waiting.filter((f) => stateOf(f)?.fetchStatus === 'fetching') : waiting.slice(0, atOnce(rule))).map(findingKey))
    const results = useQueries({
        queries: aiFindings.map((f) => rewriteQuery(qc, resumeId, rule, f, lang, active.has(findingKey(f)))),
    })
    const fetching = results.some((q) => q.isFetching)
    const running = active.size > 0
    const ready = aiFindings.flatMap((f, i) => {
        const text = results[i].data?.text
        return text ? [{ where: f.where ?? '', text }] : []
    })
    const todo = aiFindings.filter((f, i) => !results[i].isFetched && !results[i].isFetching && (!queued.has(findingKey(f)) || stopped))
    const limit = usage.data?.limit ?? null
    const left = limit === null ? todo.length : Math.max(0, limit - (usage.data?.used ?? 0))
    // A rule fixed by part of its lines (quantified_results: half the bullets with a figure) asks only for the lines
    // still needed, the ones a figure suits first (resume-api lists them so): the others stay as written.
    const want = rule.need ? Math.max(0, rule.need - ready.length - waiting.length) : todo.length
    const take = Math.min(todo.length, left, want)
    const done = queue.length - waiting.length

    const suggestAll = () => {
        if (limit === 0) return lock.paywall()
        const more = todo.slice(0, take).map(findingKey)
        setQueue((prev) => [...prev.filter((k) => !more.includes(k)), ...more])
    }
    const applyAll = async () => {
        if (lock.locked) return lock.paywall()
        let next = content
        let count = 0
        for (const r of ready) {
            const changed = setAt(next, r.where, r.text)
            if (changed) {
                next = changed
                count++
            }
        }
        if (!count) return
        setBusy(true)
        try {
            await ResumeService.createVersion(resumeId, 'bullet_rewritten')
            const { data } = await ResumeService.updateResume(resumeId, { content: next })
            qc.setQueryData(resumeKeys.one(resumeId), data)
            // Lines the fresh check still points at wait for the student to ask again.
            setQueue([])
            await qc.invalidateQueries({ queryKey: resumeKeys.check(resumeId) })
            qc.invalidateQueries({ queryKey: resumeKeys.versions(resumeId) })
            toast(t(/\[(NOMBRE|NUMBER)\]/.test(ready.map((r) => r.text).join(' ')) ? 'toastAppliedMark' : 'toastAppliedAll', { count }))
        } finally {
            setBusy(false)
        }
    }

    return (
        <article className={cn('rounded-xl bg-white p-[18px]', rule.status === 'fix' ? 'border border-warn-line' : 'border border-line')}>
            <div className="flex items-start gap-3.5">
                <span
                    className={cn('flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full text-xs font-bold', tone)}
                    aria-label={t(rule.status === 'ok' ? 'statusOk' : rule.status === 'fix' ? 'statusFix' : 'statusTip')}
                >
                    {mark}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h3 className="m-0 font-sans text-[15.5px] font-semibold tracking-normal">
                            {t(`rules.${rule.id}.title`)}
                            {findings.length > 1 ? (
                                <span className="ms-2 text-[13px] font-semibold text-warn-fg">{t('lineCount', { count: findings.length })}</span>
                            ) : null}
                        </h3>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-ink-3">{t(`groups.${rule.group}`)}</span>
                    </div>
                    <p className="m-0 text-sm leading-[1.55] text-ink-3">{t(`rules.${rule.id}.why`)}</p>
                    {rule.need && rule.need < findings.length ? (
                        <p role="status" className="m-0 rounded-lg bg-warn-bg px-3 py-2 text-[13.5px] leading-[1.5] text-warn-fg">
                            {t('needHint', { count: rule.need })}
                        </p>
                    ) : null}
                    {many && (todo.length || ready.length || running) ? (
                        <div className="flex flex-col gap-2 rounded-lg bg-fill-3 px-3 py-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="me-auto text-[13px] tabular-nums text-ink-3">
                                    {usage.data && limit !== 0
                                        ? limit === null
                                            ? t('aiUsageUnlimited', { used: usage.data.used })
                                            : t('aiUsage', { used: usage.data.used, limit, left })
                                        : null}
                                </span>
                                {(todo.length && want) || running ? (
                                    <Button
                                        variant="secondary"
                                        data-track-label="cv_check_suggest_all"
                                        className="h-9 rounded-lg px-3.5 text-[13.5px]"
                                        disabled={running || fetching || usage.isLoading || (limit !== 0 && !take)}
                                        onClick={lock.guard(suggestAll)}
                                    >
                                        {lock.locked ? <LockMark /> : null}
                                        {running
                                            ? t('suggestProgress', { done, total: queue.length })
                                            : t('suggestAll', { count: take || Math.min(todo.length, want) })}
                                    </Button>
                                ) : null}
                                {ready.length ? (
                                    <Button data-track-label="cv_check_apply_all" className="h-9 rounded-lg px-3.5 text-[13.5px]" disabled={busy || running || fetching} onClick={applyAll}>
                                        {t('applyAll', { count: ready.length })}
                                    </Button>
                                ) : null}
                            </div>
                            {limit && take && take < Math.min(todo.length, want) ? (
                                <p role="status" className="m-0 text-[13px] leading-[1.5] text-warn-fg">
                                    {t('suggestAllCapped', { left: take })}
                                </p>
                            ) : null}
                        </div>
                    ) : null}
                    {findings.length ? (
                        <ol className="m-0 flex list-none flex-col gap-2 p-0">
                            {findings.map((f, i) => (
                                <li key={`${f.where ?? ''}|${f.was ?? ''}`}>
                                    <FindingBox
                                        rule={rule}
                                        finding={f}
                                        number={findings.length > 1 ? i + 1 : 0}
                                        resumeId={resumeId}
                                        content={content}
                                        language={language}
                                        title={title}
                                        waiting={!stopped && waiting.some((w) => findingKey(w) === findingKey(f))}
                                    />
                                </li>
                            ))}
                        </ol>
                    ) : null}
                    {WITH_EXAMPLE.has(rule.id) ? (
                        <div className="mt-1 grid grid-cols-2 gap-2 text-[13.5px]">
                            <div className="rounded-lg border border-[#D1F0DC] bg-[#F2FBF5] px-3 py-2.5">
                                <span className="font-semibold text-ok-fg">{t('good')}</span>
                                <br />
                                {t(`rules.${rule.id}.good`)}
                            </div>
                            <div className="rounded-lg border border-line bg-fill-3 px-3 py-2.5">
                                <span className="font-semibold text-ink-3">{t('bad')}</span>
                                <br />
                                {t(`rules.${rule.id}.bad`)}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </article>
    )
}

// FindingBox is one offending line of a rule: what is wrong there, the AI proposal and the buttons to fix it.
function FindingBox({
    rule: r,
    finding,
    number,
    resumeId,
    content,
    language,
    title,
    waiting = false,
}: CardProps & { finding: Finding; number: number; waiting?: boolean }) {
    const rule = { ...r, where: finding.where, was: finding.was, now: finding.now }
    const t = useTranslations('check')
    const toast = useToast()
    const router = useRouter()
    const qc = useQueryClient()
    const [busy, setBusy] = useState(false)
    const isBullet = rule.status === 'fix' && BULLET_RULES.has(rule.id) && !!rule.where && rule.where !== 'summary'
    const isSummary = rule.status === 'fix' && (rule.id === 'summary' || rule.id === 'no_first_person') && rule.where === 'summary' && !!rule.was
    const lang = langOf(language)

    // A proposal for a line comes from the AI, asked only when the student presses the button: each one counts
    // against the plan (resume-api gives back one already made without counting it). Numbers it cannot know stay
    // as [NOMBRE].
    const [asked, setAsked] = useState(false)
    // Without the CV section in the plan, asking the AI and applying a change open the subscription offer.
    const lock = useLock('app_resumes')
    const needsFigure = rule.id === 'quantified_results'
    const suggestion = useQuery(rewriteQuery(qc, resumeId, r, finding, lang, asked))
    const limited = quotaReason(suggestion.error)

    const section =
        sectionOfPath(rule.where) ?? (rule.id === 'certifications' ? 'certifications' : rule.group === 'contact' || rule.id === 'file_name' ? 'contact' : null)
    const { item, line } = itemOfPath(rule.where)
    const editHref = section
        ? `/resumes/${resumeId}?section=${section}&item=${item}${rule.where?.includes('description') ? `&line=${line}` : ''}`
        : `/resumes/${resumeId}`

    const found = (() => {
        if (rule.status !== 'fix') return null
        const where = rule.where ?? ''
        const named = (s: 'experience' | 'projects' | 'education') => {
            const x = content[s]?.[item] as { company?: string; name?: string; school?: string } | undefined
            return t(`where.${s}`, { name: x?.company || x?.name || x?.school || item + 1 })
        }
        switch (rule.id) {
            case 'contact_details': {
                const missing = where.endsWith('phone')
                    ? 'phoneMissing'
                    : where.endsWith('email')
                      ? 'emailMissing'
                      : where.endsWith('location')
                        ? 'locationMissing'
                        : 'contact'
                const now = where.endsWith('phone') ? [content.contact.email, t('where.yourNumber'), content.contact.location].filter(Boolean).join(' · ') : ''
                return {
                    label: t(`where.${missing}`),
                    was: [content.contact.email, content.contact.phone, content.contact.location].filter(Boolean).join(' · '),
                    now,
                    action: where.endsWith('phone') ? t('actions.addPhone') : t('actions.edit'),
                }
            }
            case 'certifications':
                return {
                    label: t('where.certificationsEmpty'),
                    was: t('where.noCertification'),
                    now: t('where.certExample'),
                    action: t('actions.addCertification'),
                }
            case 'file_name':
                return {
                    label: t('where.fileName'),
                    was: rule.was ?? title,
                    now: rule.now ?? `${fileBase(content.contact.name, title)}.pdf`,
                    action: t('actions.rename'),
                }
            default: {
                const head = where.split(/[.[]/)[0]
                const label =
                    head === 'experience' || head === 'projects' || head === 'education'
                        ? named(head)
                        : head
                          ? t(`where.${head === 'skill_groups' ? 'skills' : head}` as 'where.skills')
                          : t('where.layout')
                const now = isBullet || isSummary ? (suggestion.data?.text ?? '') : ''
                const action = rule.id === 'quantified_results' ? t('actions.useNumber') : isBullet || isSummary ? t('actions.use') : t('actions.edit')
                return { label, was: rule.was ?? '', now, action }
            }
        }
    })()

    const apply = async () => {
        if (!found) return
        if ((isBullet || isSummary) && found.now && rule.where) {
            const next = setAt(content, rule.where, found.now)
            if (next) {
                if (lock.locked) return lock.paywall()
                setBusy(true)
                try {
                    await ResumeService.createVersion(resumeId, 'bullet_rewritten')
                    const { data } = await ResumeService.updateResume(resumeId, { content: next })
                    qc.setQueryData(resumeKeys.one(resumeId), data)
                    // The fresh check may point this card at another line: wait for the student to ask again
                    // instead of spending a rewrite on it.
                    setAsked(false)
                    await qc.invalidateQueries({ queryKey: resumeKeys.check(resumeId) })
                    qc.invalidateQueries({ queryKey: resumeKeys.versions(resumeId) })
                    // The student stays on the check to fix the other lines; a [NOMBRE] left by the rewrite is
                    // typed in later from the editor.
                    toast(t(/\[(NOMBRE|NUMBER)\]/.test(found.now) ? 'toastAppliedMark' : 'toastApplied'))
                } finally {
                    setBusy(false)
                }
                return
            }
        }
        router.push(editHref)
    }

    // A line queued by the rule's "suggest all" shows as on its way until its turn comes.
    const pending = (isBullet || isSummary) && (suggestion.isFetching || waiting)
    const aiFix = isBullet || isSummary

    return found ? (
        <div className="mt-1.5 flex flex-col gap-2 rounded-lg border border-[#FCE3CF] bg-[#FFFAF5] px-3.5 py-3">
            <span className="text-[13px] font-semibold text-warn-fg">
                {number ? <span className="me-1.5 font-mono">{number}.</span> : null}
                {found.label}
            </span>
            {found.was ? (
                <span lang={language ?? 'fr'} dir="auto" className="text-sm leading-[1.55]">
                    <span className="text-ink-4 line-through">{found.was}</span>
                </span>
            ) : null}
            {found.now ? (
                <span lang={language ?? 'fr'} dir="auto" className="text-sm leading-[1.55]">
                    <span className="rounded-[3px] bg-lime px-[3px]">{found.now}</span>
                </span>
            ) : pending ? (
                <span className="text-sm text-ink-3">{t('suggesting')}</span>
            ) : limited ? (
                <span role="alert" className="text-sm text-[#B42318]">
                    {t(limited === 'used' ? 'rewriteUsed' : 'rewritePlan')}{' '}
                    <Link href="/settings/billing" className="font-semibold underline">
                        {t('seePlans')}
                    </Link>
                </span>
            ) : (isBullet || isSummary) && suggestion.isFetched ? (
                <span className="text-sm text-ink-3">{t(needsFigure ? 'noFigure' : 'noSuggestion')}</span>
            ) : null}
            {found.now
                ? (suggestion.data?.warnings ?? []).map((k) => (
                      <span key={k} role="status" className="rounded-lg bg-warn-bg px-3 py-2 text-[13px] leading-[1.5] text-warn-fg">
                          {t(k)}
                      </span>
                  ))
                : null}
            <div className="flex flex-wrap gap-2">
                {(isBullet || isSummary) && !asked && !suggestion.isFetched && !pending ? (
                    <Button variant="secondary" data-track-label="cv_check_ask_rewrite" className="h-9 rounded-lg px-3.5 text-[13.5px]" onClick={lock.guard(() => setAsked(true))}>
                        {lock.locked ? <LockMark /> : null}
                        {t('askRewrite')}
                    </Button>
                ) : null}
                {/* A line the AI can fix is changed here, without leaving the check: only a proposal applies. */}
                {found.now || !aiFix ? (
                    <Button data-track-label="cv_check_apply" className="h-9 rounded-lg px-3.5 text-[13.5px]" disabled={busy || pending} onClick={apply}>
                        {found.action}
                    </Button>
                ) : null}
                <Link href={editHref} data-track-label="cv_check_fix_yourself" className="inline-flex h-9 items-center px-3 text-[13.5px] font-medium no-underline">
                    {t('fixYourself')}
                </Link>
            </div>
        </div>
    ) : null
}
