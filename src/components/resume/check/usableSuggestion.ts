// The line rules of the CV check (resume-api core/ats.go), so a proposal that would break them again is never offered.
const FIGURE = /[0-9]|\[NOMBRE\]|\[NUMBER\]/
const FIRST_PERSON = /(^|[^\p{L}])(je|j'|j’|moi|mon|ma|mes|i|my|me)([^\p{L}]|$)/iu
const SMALL_DIGIT = /(^|[\s(])([1-9])\s+\p{L}{3,}/u
const BIG_WORDS =
    /\b(dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|cent|mille|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|hundred|thousand)\b/i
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

const LINE_CHECKS: Record<string, (s: string) => boolean> = {
    action_verbs: startsWithPastVerb,
    short_bullets: (s) => runes(s.trim()) <= MAX_BULLET,
    no_first_person: (s) => !FIRST_PERSON.test(s),
    number_style: (s) => !SMALL_DIGIT.test(s) && !BIG_WORDS.test(s),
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

// usableSuggestion is the AI proposal worth applying: not the line as it already is and passing the rule the check
// found, preferring one that passes every line rule so the fix does not raise another point. Applying anything else
// would leave the same finding.
export function usableSuggestion(suggestions: string[], was: string, rule: string, where?: string): string {
    const same = was.trim()
    const ok = suggestions.filter((s) => s.trim() !== '' && s.trim() !== same && passesRule(rule, s, where))
    if (where === 'summary') return ok[0] ?? ''
    return ok.find((s) => Object.values(LINE_CHECKS).every((check) => check(s))) ?? ok[0] ?? ''
}
