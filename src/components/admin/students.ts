import type { Payment } from '@/types/plan'
import type { EmailUsage, ResumeUsage, UsageItem, UserQuery, UserStatus } from '@/types/user'

export const PAGE_SIZE = 25

// studentsQuery is what the list asks account-api: students only, latest connection first, the search trimmed, the page never below 1.
export function studentsQuery(search: string, status: UserStatus, page: number): UserQuery {
    const q = search.trim().slice(0, 100)
    return {
        role: 'candidate',
        sort: 'last_login',
        page: Math.max(1, Math.floor(page) || 1),
        page_size: PAGE_SIZE,
        ...(q ? { q } : {}),
        ...(status ? { status } : {}),
    }
}

// newStudentsQuery counts the students who signed up after `since` (the total of a page of one).
export const newStudentsQuery = (since: string): UserQuery => ({ role: 'candidate', created_after: since, page: 1, page_size: 1 })

// pages counts the pages of a list (at least 1).
export function pages(total: number, size = PAGE_SIZE): number {
    return Math.max(1, Math.ceil(total / size))
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// studentId keeps an id from the address bar only when it is one.
export const studentId = (v: unknown) => (typeof v === 'string' && uuid.test(v) ? v.toLowerCase() : '')

export const REFUND_DAYS = 7

export type UsageKey = 'resumes' | 'downloads' | 'aiRewrites' | 'applications' | 'aiDrafts' | 'aiMatches' | 'aiScores' | 'recruiterSearches'
// UsagePeriod is what the limit is counted over: the calendar month, the Tunis day, the life of the account, or the
// current period of the subscription.
export type UsagePeriod = 'month' | 'day' | 'account' | 'subscription'
// UsageLevel: "none" the plan allows nothing of it, "near" 80% or more used, "full" the limit is reached.
export type UsageLevel = 'unlimited' | 'none' | 'ok' | 'near' | 'full'
export type UsageRow = { key: UsageKey; period: UsagePeriod; used: number; limit: number | null; level: UsageLevel; percent: number }

const usageRow = (key: UsageKey, period: UsagePeriod, item: UsageItem): UsageRow => {
    const { used, limit } = item
    if (limit === null) return { key, period, used, limit, level: 'unlimited', percent: 0 }
    if (limit <= 0) return { key, period, used, limit: 0, level: 'none', percent: used > 0 ? 100 : 0 }
    const percent = Math.min(100, Math.round((used / limit) * 100))
    return { key, period, used, limit, level: used >= limit ? 'full' : percent >= 80 ? 'near' : 'ok', percent }
}

// resumeUsageRows are the rows resume-api counts: CVs, downloads, AI rewrites.
export const resumeUsageRows = (u: ResumeUsage): UsageRow[] => [
    usageRow('resumes', 'account', u.resumes),
    usageRow('downloads', 'subscription', u.downloads),
    usageRow('aiRewrites', 'month', u.ai_rewrites),
]

// emailUsageRows are the rows email-api counts. Without a subscription the applications are a few over the life of
// the account; a plan that sends nothing says it with a limit of 0.
export const emailUsageRows = (u: EmailUsage): UsageRow[] => {
    const a = u.applications
    return [
        usageRow('applications', a.mode === 'original' ? 'account' : 'month', a.mode === 'none' ? { used: a.used, limit: 0 } : a),
        usageRow('aiDrafts', 'month', u.ai_drafts),
        usageRow('aiMatches', 'month', u.ai_matches),
        usageRow('aiScores', 'day', u.ai_scores),
        usageRow('recruiterSearches', 'day', u.recruiter_searches),
    ]
}

// Refund is where a payment stands with the refund rule: refunded in full within 7 days when nothing was used.
// "open": still refundable until `until`; "used": something a subscription pays for was used since the payment;
// "unknown": the payment is recent but what was used could not be read, so nothing is claimed.
export type Refund = { state: 'open'; until: Date } | { state: 'used'; by: 'download' | 'application' | 'both' } | { state: 'unknown' }

// refund applies the rule to one payment. downloadAt and sentAt are the last CV download and the last application
// sent with the CV built in 9itchi (null: never; undefined: not read). null: the rule does not apply (nothing was
// paid, or the 7 days are over).
export function refund(
    p: Pick<Payment, 'completed_at' | 'amount_millimes'>,
    downloadAt: string | null | undefined,
    sentAt: string | null | undefined,
    now: Date,
): Refund | null {
    if (!p.completed_at || p.amount_millimes <= 0) return null
    const paid = new Date(p.completed_at).getTime()
    const until = paid + REFUND_DAYS * 24 * 60 * 60 * 1000
    if (Number.isNaN(paid) || now.getTime() >= until) return null
    const since = (at: string | null | undefined) => !!at && new Date(at).getTime() >= paid
    const download = since(downloadAt)
    const application = since(sentAt)
    if (download || application) return { state: 'used', by: download && application ? 'both' : download ? 'download' : 'application' }
    if (downloadAt === undefined || sentAt === undefined) return { state: 'unknown' }
    return { state: 'open', until: new Date(until) }
}
