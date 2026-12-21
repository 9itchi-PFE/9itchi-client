import type { ActiveSubscriptions, FunnelReport, FunnelSource, SourcesReport } from '@/types/statistics'
import { rate } from './stats'

// A cohort smaller than this is too small to read a percentage from.
export const SMALL_COHORT = 20

export const isSmallCohort = (registered: number) => registered < SMALL_COHORT

export type SourceNames = { all: string; unknown: string; direct: string; other: string }

// Brands as people write them; any other source keeps the name statistics-api stored (a referrer host or a campaign tag).
const BRANDS: Record<string, string> = {
    google: 'Google',
    bing: 'Bing',
    facebook: 'Facebook',
    instagram: 'Instagram',
    linkedin: 'LinkedIn',
    chatgpt: 'ChatGPT',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    whatsapp: 'WhatsApp',
}

// sourceLabel is a readable name for a source: the reserved ones (all, unknown, direct, other) are translated.
export function sourceLabel(source: string, names: SourceNames): string {
    const key = source.trim().toLowerCase()
    if (key === '' || key === 'unknown') return names.unknown
    if (key === 'all') return names.all
    if (key === 'direct') return names.direct
    if (key === 'other') return names.other
    return BRANDS[key] ?? source.trim()
}

export type SourceRow = { source: string; registrations: number; share: number | null }

// sourceRows is the registrations of each source over the period, biggest first, with their share of all registrations.
// A source with no registration (only later steps of older students) is left out.
export function sourceRows(report: SourcesReport | undefined): { rows: SourceRow[]; total: number } {
    const counted = (report?.sources ?? [])
        .map((s) => ({ source: s.source, registrations: s.metrics?.user_registered?.total ?? 0 }))
        .filter((s) => s.registrations > 0)
        .sort((a, b) => b.registrations - a.registrations || a.source.localeCompare(b.source))
    const total = counted.reduce((sum, s) => sum + s.registrations, 0)
    return { rows: counted.map((s) => ({ ...s, share: rate(s.registrations, total) })), total }
}

export type FunnelStage = 'first_cv' | 'first_application' | 'paid'
export const FUNNEL_STAGES: FunnelStage[] = ['first_cv', 'first_application', 'paid']

export type FunnelStepRow = {
    stage: FunnelStage
    count: number
    // ofPrevious: share of the students who reached the step before (registered for the first step); can pass 100 for
    // the payment, a student being able to pay without applying.
    ofPrevious: number | null
    ofRegistered: number | null
}
export type FunnelRow = { source: string; registered: number; small: boolean; steps: FunnelStepRow[] }

export function funnelRow(f: FunnelSource): FunnelRow {
    let previous = f.registered
    const steps = FUNNEL_STAGES.map((stage) => {
        const count = f[stage]?.count ?? 0
        const row = { stage, count, ofPrevious: rate(count, previous), ofRegistered: rate(count, f.registered) }
        previous = count
        return row
    })
    return { source: f.source, registered: f.registered, small: isSmallCohort(f.registered), steps }
}

// funnelRows is the total first, then each source with students, the biggest cohort first.
export function funnelRows(report: FunnelReport | undefined): FunnelRow[] {
    if (!report?.total) return []
    const sources = (report.sources ?? [])
        .filter((s) => s.registered > 0)
        .sort((a, b) => b.registered - a.registered || a.source.localeCompare(b.source))
    return [report.total, ...sources].map(funnelRow)
}

// subscriptionFigures is the active subscriptions now and on the last day of the period (null when the series is empty).
export function subscriptionFigures(data: ActiveSubscriptions | undefined): { current: number; atEnd: number | null } | undefined {
    if (!data) return undefined
    const last = data.series?.[data.series.length - 1]
    return { current: data.current ?? 0, atEnd: last ? last.value : null }
}
