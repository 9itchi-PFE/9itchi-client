// statistics-api: what happened day by day. A metric counts events (user_registered, email_sent, email_opened,
// email_failed, payment_completed...) or sums an amount (revenue_millimes).
export type MetricPoint = { day: string; value: number }
export type MetricSummary = { total: number; series: MetricPoint[] }
export type PaymentReport = {
    from: string
    to: string
    completed: number
    failed: number
    // abandoned: payments the student left without paying; not a failure and not in success_rate.
    abandoned: number
    // success_rate: completed / (completed + failed), 0..1; null when none finished.
    success_rate: number | null
    days: { day: string; completed: number; failed: number; abandoned: number }[]
    by_stage: { stage: string; count: number }[]
    by_reason: { reason: string; count: number }[]
    // by_code: the bank or Flouci code of the failed payments.
    by_code: { code: string | number; count: number }[]
}
export type Dashboard = { from: string; to: string; metrics: Record<string, MetricSummary> }

// Attribution: where the students come from. source = utm_source, else the referrer host, else 'direct'; 'unknown' =
// no first touch recorded (older account or client); 'other' = past the 50 sources kept apart. Aggregates only.
export type SourceMetrics = { source: string; metrics: Record<string, MetricSummary> }
export type SourcesReport = { from: string; to: string; sources: SourceMetrics[] }
// FunnelStep: students of the cohort who reached the step (even after the period) and their share of the registered.
export type FunnelStep = { count: number; rate: number | null }
export type FunnelSource = {
    source: string
    registered: number
    first_cv: FunnelStep
    first_application: FunnelStep
    paid: FunnelStep
    revenue_millimes: number
}
// FunnelReport: the cohort registered in the period, per source and in total (source 'all').
export type FunnelReport = { from: string; to: string; total: FunnelSource; sources: FunnelSource[] }
// ActiveSubscriptions: students with a paid subscription running at the end of each UTC day, and now.
export type ActiveSubscriptions = { from: string; to: string; current: number; series: MetricPoint[] }

// Credit tracker: what an AI provider or a plugin consumed this month against the quota the admin set.
// The token itself never comes back, only whether one is set and its last characters.
export type Integration = {
    provider: string
    label: string
    kind: 'ai' | 'plugin'
    unit: string
    quota: number
    used: number
    remaining: number
    percent: number
    has_token: boolean
    token_hint: string
    // What is left on the provider account right now (all its users, not only 9itchi); null when unknown.
    // With several keys it is the sum over the keys in use.
    balance?: { left: number; limit: number; resets_on: string } | null
    keys: IntegrationKey[]
}
// One API key of a provider: added here by an admin ('admin', editable) or read from the server configuration ('env',
// read-only, id 'env-<fingerprint>'). active = the key is in use: an enabled admin key, or an env key while the provider
// has no enabled admin key. used = what 9itchi spent with it this month.
export type IntegrationKey = {
    id: string
    label: string
    hint: string
    source: 'admin' | 'env'
    enabled: boolean
    used: number
    active: boolean
    balance?: { left: number; limit: number; resets_on: string } | null
}
export type Integrations = { month: string; integrations: Integration[] }
// quota sets the monthly quota (0 = none). Keys have their own routes.
export type IntegrationUpdate = { quota?: number }
export type IntegrationKeyCreate = { label?: string; token: string }
// token replaces the key's value; send only what changes.
export type IntegrationKeyUpdate = { label?: string; enabled?: boolean; token?: string }
