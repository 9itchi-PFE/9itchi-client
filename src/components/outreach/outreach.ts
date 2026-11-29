// Helpers of Recruiter Radar and « Email from a link », kept pure for the tests.
import type { Recruiter, RecruiterSearchInput } from '@/types/recruiter'

export type LinkSource = '9itchi' | 'linkedin' | 'other'

const OWN_HOSTS = ['9itchi-pfe.com', 'www.9itchi-pfe.com']

// linkSource says where an offer link points, as the chip under the field shows it; null: not a web link yet.
// appHost is the host the app runs on (a 9itchi offer shared from a local or preview build).
export function linkSource(raw: string, appHost?: string): LinkSource | null {
    let u: URL
    try {
        u = new URL(raw.trim())
    } catch {
        return null
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    const host = u.hostname.toLowerCase()
    if (!host.includes('.') && host !== 'localhost') return null
    if ((OWN_HOSTS.includes(host) || (appHost && host === appHost.toLowerCase())) && /^\/offres\/[^/]+\/?$/.test(u.pathname)) return '9itchi'
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com') || host === 'lnkd.in') return 'linkedin'
    return 'other'
}

// offerLink is a typed offer link as sent: a LinkedIn search or collection page with a job open (currentJobId) becomes
// that job's own page.
export function offerLink(raw: string): string {
    const s = raw.trim()
    try {
        const u = new URL(s)
        const host = u.hostname.toLowerCase()
        const id = u.searchParams.get('currentJobId') ?? ''
        if ((host === 'linkedin.com' || host.endsWith('.linkedin.com')) && /^\d+$/.test(id)) return `https://www.linkedin.com/jobs/view/${id}/`
    } catch {
        // not a link yet: kept as typed
    }
    return s
}

export const OFFER_TEXT_MAX = 40000

// offerFromHash reads what the « Send to 9itchi » button put after the # of /outreach/link (never sent to a server):
// u = the offer's link, t = the text of its page. null when there is no link.
export function offerFromHash(hash: string): { url: string; text: string } | null {
    const p = new URLSearchParams(hash.replace(/^#/, ''))
    const url = (p.get('u') ?? '').trim()
    if (!url) return null
    return { url: offerLink(url), text: (p.get('t') ?? '').trim().slice(0, OFFER_TEXT_MAX) }
}

// bookmarklet is the « Send to 9itchi » bookmark: on any offer page (LinkedIn included) it takes the text the student
// selected, else the offer's part of the page, and opens /outreach/link of the app with the link and the text after #.
// It runs in the student's own browser, on the page they opened: 9itchi never fetches the site.
export function bookmarklet(origin: string): string {
    const js =
        "(function(){var s=String(window.getSelection()||'').trim();" +
        // LinkedIn's search-results page keeps the offer in #JobDetails_AboutTheJob_<id>, outside its <main> (the list).
        "var m=document.querySelector('[id^=JobDetails_AboutTheJob],.jobs-description,.jobs-search__job-details,.job-view-layout,[class*=job-description],[class*=jobDescription],main,article')||document.body;" +
        "var t=s.length>200?s:document.title+'\\n\\n'+m.innerText;" +
        `window.open(${JSON.stringify(origin + '/outreach/link')}+'#u='+encodeURIComponent(location.href)+'&t='+encodeURIComponent(t.slice(0,20000)),'_blank')})()`
    return 'javascript:' + encodeURIComponent(js)
}

// Tunis keeps UTC+1 all year (no summer time since 2009): a datetime-local value is read and written at +01:00,
// whatever the browser's own zone.
const TUNIS_MS = 60 * 60_000

// tunisInput is a date as a datetime-local input shows it in Tunis time.
export function tunisInput(d: Date): string {
    return new Date(d.getTime() + TUNIS_MS).toISOString().slice(0, 16)
}

// fromTunisInput reads a datetime-local value typed in Tunis time; null when it is not a date.
export function fromTunisInput(value: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
    const d = new Date(`${value}:00+01:00`)
    return Number.isNaN(d.getTime()) ? null : d
}

const DAY = 24 * 60 * 60_000

// scheduleOk says whether email-api takes this time: more than a minute ahead, at most a year.
export function scheduleOk(at: Date | null, now = new Date()): at is Date {
    if (!at) return false
    const ms = at.getTime() - now.getTime()
    return ms > 60_000 && ms <= 365 * DAY
}

// initials are the letters of the avatar of a recruiter (two at most).
export function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

// CONTRACTS are the contract chips of the radar's search, as email-api names them.
export const CONTRACTS = ['pfe', 'stage', 'alternance', 'cdi', 'cdd'] as const
export type Contract = (typeof CONTRACTS)[number]

// COUNTRIES the radar searches in (ISO 3166 alpha-2), Tunisia first and by default.
export const COUNTRIES = ['TN', 'FR', 'MA', 'DZ', 'BE', 'CA', 'DE', 'CH', 'LU', 'IT', 'ES', 'GB', 'NL', 'QA', 'AE', 'SA'] as const

export const GOAL_MAX = 300
export const KEYWORDS_MAX = 10
export const KEYWORD_MAX = 40
export const CONTACTS_MAX = 10
export const CONTACTS_DEFAULT = 5
export const CITY_MAX = 80

// TN_CITIES are the cities offered in the radar's city field when the country is Tunisia (any other can be typed).
export const TN_CITIES = [
    'Tunis',
    'Ariana',
    'Ben Arous',
    'La Manouba',
    'La Marsa',
    'Nabeul',
    'Hammamet',
    'Bizerte',
    'Zaghouan',
    'Béja',
    'Jendouba',
    'Le Kef',
    'Siliana',
    'Sousse',
    'Monastir',
    'Mahdia',
    'Sfax',
    'Kairouan',
    'Kasserine',
    'Sidi Bouzid',
    'Gabès',
    'Médenine',
    'Djerba',
    'Zarzis',
    'Tataouine',
    'Gafsa',
    'Tozeur',
    'Kébili',
] as const

// KEYWORD_IDEAS are keyword chips the student can add in one click (fields and tools companies list in their pages).
export const KEYWORD_IDEAS = [
    'React',
    'Angular',
    'Node.js',
    'Java',
    'Spring Boot',
    'Python',
    '.NET',
    'PHP',
    'Flutter',
    'Data science',
    'Machine learning',
    'Power BI',
    'DevOps',
    'Cloud',
    'Cybersécurité',
    'UI/UX',
    'Embedded',
    'IoT',
    'ERP',
    'Marketing digital',
    'Finance',
    'Audit',
    'Génie civil',
    'Électrique',
] as const

// contactsMax is the most contacts a search may ask for: each person found takes one of today's credits
// (remaining null: no daily limit).
export function contactsMax(remaining: number | null | undefined): number {
    if (remaining == null) return CONTACTS_MAX
    return Math.min(CONTACTS_MAX, Math.max(1, Math.floor(remaining)))
}

// addGoalIdea adds an idea to the goal typed (after a comma), unless it is already in it; cut to GOAL_MAX.
export function addGoalIdea(goal: string, idea: string): string {
    const g = goal.trim()
    if (g.toLowerCase().includes(idea.toLowerCase())) return goal
    return (g ? `${g}, ${idea}` : idea).slice(0, GOAL_MAX)
}

// countryName is the country's name in the page's language (the code when the browser cannot name it).
export function countryName(code: string, locale: string): string {
    try {
        return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code
    } catch {
        return code
    }
}

// addKeyword adds a typed keyword (trimmed, cut to 40 characters) unless it is empty, already there, or the list is full.
export function addKeyword(list: string[], typed: string): string[] {
    const w = typed.trim().replace(/\s+/g, ' ').slice(0, KEYWORD_MAX).trim()
    if (!w || list.length >= KEYWORDS_MAX || list.some((k) => k.toLowerCase() === w.toLowerCase())) return list
    return [...list, w]
}

export type SearchForm = {
    resumeId: string
    goal: string
    contract: Contract | ''
    keywords: string[]
    country: string
    city?: string
    contacts: number
    // remaining: today's credits left (null or absent: no limit); contacts is cut to it.
    remaining?: number | null
}

// buildSearch is the body of POST /recruiters/search from the form, within email-api's limits; null without a CV.
export function buildSearch(f: SearchForm): RecruiterSearchInput | null {
    if (!f.resumeId) return null
    const keywords = f.keywords.reduce<string[]>(addKeyword, [])
    const country = /^[A-Za-z]{2}$/.test(f.country.trim()) ? f.country.trim().toUpperCase() : 'TN'
    const n = Math.round(Number(f.contacts))
    const most = contactsMax(f.remaining)
    const city = (f.city ?? '').trim().replace(/\s+/g, ' ').slice(0, CITY_MAX)
    return {
        resume_id: f.resumeId,
        goal: f.goal.trim().slice(0, GOAL_MAX),
        contract: (CONTRACTS as readonly string[]).includes(f.contract) ? f.contract : '',
        keywords,
        country,
        city: city || undefined,
        contacts: Math.min(most, Number.isFinite(n) ? Math.max(1, n) : CONTACTS_DEFAULT),
    }
}

// SEARCH_STEPS are the progress steps shown while email-api searches (up to 45 s): each one starts at its time in
// ms, the last one stays until the answer.
export const SEARCH_STEPS = [
    { key: 'resume', at: 0 },
    { key: 'companies', at: 3_000 },
    { key: 'people', at: 12_000 },
    { key: 'ranking', at: 28_000 },
] as const

// searchStep is the index of the step shown after elapsed ms.
export function searchStep(elapsed: number): number {
    let i = 0
    SEARCH_STEPS.forEach((s, n) => {
        if (elapsed >= s.at) i = n
    })
    return i
}

// domainOf keeps the host of a company domain written with or without https:// (no www).
export function domainOf(typed: string): string {
    const s = typed.trim().toLowerCase()
    if (!s) return ''
    try {
        return new URL(s.includes('://') ? s : `https://${s}`).hostname.replace(/^www\./, '')
    } catch {
        return s
    }
}

// faviconUrl is the company's icon from Google's favicon service; null when there is no usable domain.
export function faviconUrl(domain: string): string | null {
    const host = domainOf(domain)
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`
}

// logoSources are the images to try for a company, in order: its logo (http(s) only), then the favicon of its domain.
// None left: the initial is shown.
export function logoSources(r: Pick<Recruiter, 'logo_url' | 'domain'>): string[] {
    const out: string[] = []
    const logo = (r.logo_url ?? '').trim()
    if (/^https?:\/\/[^/\s]+/i.test(logo)) out.push(logo)
    const icon = faviconUrl(r.domain)
    if (icon) out.push(icon)
    return out
}

// companyInitial is the letter shown instead of a favicon (company first, then the person).
export function companyInitial(company: string, name = ''): string {
    const c = (company.trim() || name.trim())[0]
    return c ? c.toUpperCase() : '?'
}

// whyOf is the matched keywords of a prospect (old rows have none).
export const whyOf = (r: Pick<Recruiter, 'matched_keywords'>) => (r.matched_keywords ?? []).filter(Boolean)

// emailOk is a light check of an address typed by the student (email-api checks it again).
export const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())
