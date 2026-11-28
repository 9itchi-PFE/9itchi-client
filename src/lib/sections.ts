// Sections of the app a plan (or a grant of the team) opens to a student. payments-api sends the student's
// quotas (plan and grant merged) in GET /subscriptions/me: app_<section> = 0 closes the section (the services
// answer 402), a missing key or any other value leaves it open. Free sets them all to 0, the paid plans to 1.
export const SECTIONS = ['app_resumes', 'app_books', 'app_applications', 'app_outreach', 'app_alerts'] as const
export type Section = (typeof SECTIONS)[number]

export type Quotas = Record<string, number> | undefined | null

// opens says whether the quotas leave a key open: closed only when it is 0. It also reads the AI limits
// (ai_matches_per_month, ai_scores_per_day = 0: the AI part is hidden).
export const opens = (quotas: Quotas, key: string) => !(quotas && key in quotas && quotas[key] === 0)

const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + '/')

// sectionsOf lists the sections a page belongs to; the page opens when one of them is open. Empty: always open
// (offers, an offer, notifications, support, settings, billing).
export function sectionsOf(path: string): Section[] {
    if (under(path, '/resumes')) return ['app_resumes']
    if (under(path, '/books')) return ['app_books']
    if (under(path, '/applications') || under(path, '/emails/compose') || /^\/jobs\/[^/]+\/apply(\/|$)/.test(path)) return ['app_applications']
    if (under(path, '/outreach')) return ['app_outreach']
    if (under(path, '/settings/alerts') || under(path, '/preferences')) return ['app_alerts']
    if (under(path, '/settings/gmail')) return ['app_applications', 'app_outreach']
    return []
}

// canOpen says whether a student may open a page; admins open everything.
export function canOpen(path: string, quotas: Quotas, admin = false): boolean {
    if (admin) return true
    const keys = sectionsOf(path)
    return keys.length === 0 || keys.some((k) => opens(quotas, k))
}

// onboardingNext is where a sign-up step goes when its section is closed: the CV import (/resumes/upload), then
// the preferences (/preferences), then the offers.
export function onboardingNext(path: string, quotas: Quotas): string | null {
    if (under(path, '/resumes/upload') && !opens(quotas, 'app_resumes')) return opens(quotas, 'app_alerts') ? '/preferences' : '/jobs'
    if (under(path, '/preferences') && !opens(quotas, 'app_alerts')) return '/jobs'
    return null
}
