// AdminUser is an account as the admin sees it (account-api).
export type AdminUser = {
    id: string
    name: string
    email: string
    role: 'admin' | 'candidate'
    status: 'active' | 'suspended' | (string & {})
    school?: string
    language: string
    created_at: string
    updated_at: string
    // last_login_at is the last sign-in or token renewal (silent, not a use of the product); null if never signed in.
    last_login_at?: string | null
    // last_active_at is the last real interaction (a click reported by the client); null/absent if none was ever reported.
    last_active_at?: string | null
    // tracking_id is the pseudonymous id the client gives Umami for this student (16 hex characters).
    tracking_id?: string
}

export type UserStatus = '' | 'active' | 'suspended'

// UserQuery is what the list is asked for: a search on name or email, a status, a page (from 1).
export type UserQuery = {
    q?: string
    status?: UserStatus
    role?: 'candidate' | 'admin'
    // sort "last_login": most recent sign-in first; created_after (ISO instant): only accounts created after it.
    sort?: 'last_login'
    created_after?: string
    page: number
    page_size: number
}

export type UserList = { items: AdminUser[]; total: number; page: number; page_size: number }

// UserNote is the team's internal note about a student. updated_at is null when nothing was ever written.
export type UserNote = { user_id: string; note: string; updated_at: string | null }

// LastUse is how many times a student used something a subscription pays for, and when they last did (resume-api:
// CV downloads; email-api: applications sent with the CV built in 9itchi).
export type LastUse = { count: number; last_at: string | null }

// UserCV is where a student's CV stands for the team: counts only (resume-api).
export type UserCV = { resume_id: string; title: string; resumes: number; version: number; passed: number; total: number; to_fix: number; updated_at: string }

// UsageItem is one limit of the plan and how much of it a student used; limit null: the plan sets none.
export type UsageItem = { limit: number | null; used: number }

// EmailUsage is a student's use of the plan in email-api. Applications: mode "plan" counts the month, "original"
// (no subscription) the life of the account, "none" the plan sends nothing (its limit is null). AI scores and
// recruiter searches count per Tunis day, the rest per month.
export type EmailUsage = {
    applications: UsageItem & { mode: 'plan' | 'original' | 'none' | (string & {}) }
    ai_drafts: UsageItem
    ai_matches: UsageItem
    ai_scores: UsageItem
    recruiter_searches: UsageItem
}

// ResumeUsage is a student's use of the plan in resume-api: CVs over the life of the account, downloads over the
// current period of the subscription, AI rewrites per month.
export type ResumeUsage = { resumes: UsageItem; downloads: UsageItem; ai_rewrites: UsageItem }

// Me is the signed-in student's own account, as account-api returns it.
export const YEARS = ['l3', 'm1', 'm2', 'ing1', 'ing2', 'ing3', 'other'] as const
export type Year = (typeof YEARS)[number]
// ProfileMore is the optional rest of the profile (account-api): each value '' when not given.
export type ProfileMore = { phone: string; city: string; speciality: string; year: Year | ''; linkedin: string; github: string }
export type Me = {
    id: string
    name: string
    email: string
    role: string
    status: string
    school?: string
    language: string
    has_photo?: boolean
    // The pseudonymous id of the account for analytics (account-api, 16 hex characters; absent from an old account-api).
    tracking_id?: string
} & Partial<ProfileMore>
// MeInput is what the student changes: '' clears a value, a key left out keeps it.
export type MeInput = { name: string; school: string } & Partial<ProfileMore>

// VerificationExemption is an email domain whose sign-ups skip the emailed code (account-api, admin).
export type VerificationExemption = { domain: string; created_at: string }

// ActivityDay is what a student did on one Tunis day (account-api): interactions = clicks, pages = pages visited,
// last_page = the folded path of the last one.
export type ActivityDay = { day: string; interactions: number; pages: number; last_page: string; last_at: string }

// ActivityEventItem is one step of the trail of a student's day (account-api): at = RFC3339 UTC, page = folded path,
// kind = page | click | tab | menu | toggle | summary | button | link | other, label = a fixed interface label, a
// target path for a link, or 'unlabelled' (empty for a page view).
export type ActivityEventItem = { at: string; page: string; kind: string; label: string }

// DayEvents is the trail of one Tunis day, oldest first; total can be larger than items when the day was cut.
export type DayEvents = { user_id: string; day: string; items: ActivityEventItem[]; total: number }

// UserActivity is the active days of a student over the last `days` days, oldest first; days without activity are absent.
export type UserActivity = { user_id: string; days: number; items: ActivityDay[] }

// ActivityRow is one student of the activity overview: active_days and interactions count the last `days` days,
// last_page is where the student was on their latest active day ('' = never active).
export type ActivityRow = {
    id: string
    name: string
    email: string
    email_verified: boolean
    tracking_id: string
    created_at: string
    last_login_at: string | null
    last_active_at: string | null
    active_days: number
    interactions: number
    last_page: string
}

export type ActivityOverview = { items: ActivityRow[]; total: number; page: number; limit: number; days: number }
