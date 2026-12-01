import type { RewriteGoal } from '@/types/resume'

// The line rules of the CV check (resume-api core/ats.go), so a proposal that would break them again is never offered.
const FIGURE = /[0-9]|\[NOMBRE\]|\[NUMBER\]/
const FIRST_PERSON = /(^|[^\p{L}])(je|j'|j’|moi|mon|ma|mes|i|my|me)([^\p{L}]|$)/iu
const SMALL_DIGIT = /(^|[\s(])[1-9]\s+(\p{L}{3,})/gu
const BIG_WORDS =
    /\b(dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|septante|nonante|cent|mille|million|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)s?\b/i
// A word after a small figure that makes it a measure ("2 sec", "6 mois"): the figure stays in digits.
const UNITS = new Set(
    (
        'sec secs second seconds seconde secondes min mins minute minutes hour hours heure heures day days jour jours week weeks semaine semaines ' +
        'month months mois year years ans année années times fois percent pourcent points point stars étoiles'
    ).split(' '),
)
export const MAX_BULLET = 200
const IRREGULAR_PAST = new Set(
    (
        'built led made wrote ran won drove taught grew set cut got gave took found began brought held kept sold spent met chose rebuilt put shipped sped ' +
        'understood overcame oversaw undertook conçu mis pris écrit fait construit produit traduit réduit introduit conduit résolu obtenu soutenu maintenu ' +
        'acquis remis permis ouvert offert découvert couvert atteint rejoint suivi établi réussi fourni défini dirigé'
    ).split(' '),
)

const runes = (s: string) => [...s].length

export function startsWithPastVerb(s: string): boolean {
    const w = (s.replace(/^[^\p{L}]+/u, '').split(/[^\p{L}-]/u)[0] ?? '').toLowerCase()
    if (!w) return false
    if (IRREGULAR_PAST.has(w)) return true
    return ['é', 'ée', 'és', 'ées', 'ed'].some((suf) => w.endsWith(suf) && runes(w) > runes(suf) + 1)
}

export function badNumberStyle(s: string): boolean {
    if (BIG_WORDS.test(s)) return true
    return [...s.matchAll(SMALL_DIGIT)].some((m) => !UNITS.has(m[2].toLowerCase()))
}

const LINE_CHECKS: Record<string, (s: string) => boolean> = {
    action_verbs: startsWithPastVerb,
    short_bullets: (s) => runes(s.trim()) <= MAX_BULLET,
    no_first_person: (s) => !FIRST_PERSON.test(s),
    number_style: (s) => !badNumberStyle(s),
}

// The rewrite goal sent for each rule, so the AI fixes that rule rather than the line in general.
export const GOALS: Record<string, RewriteGoal> = {
    quantified_results: 'quantify',
    short_bullets: 'shorten',
    number_style: 'numbers',
    action_verbs: 'verb',
    no_first_person: 'person',
}

// passesRule says whether text no longer breaks the rule the check found on its line.
export function passesRule(rule: string, text: string, where?: string): boolean {
    if (where === 'summary') {
        const n = runes(text.trim())
        return n >= 80 && n <= 500 && (rule !== 'no_first_person' || !FIRST_PERSON.test(text))
    }
    if (rule === 'quantified_results') return FIGURE.test(text)
    return LINE_CHECKS[rule]?.(text) ?? true
}

const numbers = (s: string) => s.match(/\d+(?:[.,]\d+)?/g) ?? []

// keepsFigures: every figure of the original is still there (a model may spell "99%" out or drop it). Fixing the
// number style may turn a small count into words, so only figures of 10 and above must stay then.
function keepsFigures(was: string, s: string, rule: string): boolean {
    const have = new Set(numbers(s))
    return numbers(was).every((n) => have.has(n) || (rule === 'number_style' && Number(n) < 10))
}

// usableSuggestion is the AI proposal worth applying: not the line as it already is, fixing the rule the check found,
// keeping the original's figures and breaking no line rule the original passed. Anything else would bring the same
// point back, or another one, after the fix.
export function usableSuggestion(suggestions: string[], was: string, rule: string, where?: string): string {
    return usableSuggestions(suggestions, was, rule, where)[0] ?? ''
}

// usableSuggestions keeps every proposal usableSuggestion would accept, in the AI's order.
export function usableSuggestions(suggestions: string[], was: string, rule: string, where?: string): string[] {
    const same = was.trim()
    return suggestions.filter(
        (s) =>
            s.trim() !== '' &&
            s.trim() !== same &&
            passesRule(rule, s, where) &&
            keepsFigures(was, s, rule) &&
            (where === 'summary' || Object.values(LINE_CHECKS).every((check) => check(s) || !check(was))),
    )
}
