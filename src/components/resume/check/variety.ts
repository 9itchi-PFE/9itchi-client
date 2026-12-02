import type { ResumeContent } from '@/types/resume'

// openingVerb is the first word of a line, lower case ("développé"), or '' when there is none.
export function openingVerb(s: string): string {
    return (s.replace(/^[^\p{L}]+/u, '').split(/[^\p{L}'’-]/u)[0] ?? '').toLowerCase()
}

// measureOf is what a line counts: the word after its figure or [NOMBRE] mark ("utilisateurs", "ms", "%"), or ''.
export function measureOf(s: string): string {
    const m = s.match(/(?:\[(?:NOMBRE|NUMBER)\]|\d+(?:[.,]\d+)?)\s*(%|\p{L}{2,})/u)
    return m ? m[1].toLowerCase() : ''
}

// otherLines are the bullets of the CV by path, with a proposal already received standing for its line, except the
// line being rewritten: what the new proposal should not repeat.
export function otherLines(content: ResumeContent | undefined, proposals: Map<string, string>, where: string): string[] {
    const lines = new Map<string, string>()
    for (const s of ['experience', 'projects'] as const) {
        ;(content?.[s] ?? []).forEach((item, i) => item.description?.forEach((d, j) => lines.set(`${s}[${i}].description[${j}]`, d)))
    }
    for (const [w, text] of proposals) if (text) lines.set(w, text)
    lines.delete(where)
    return [...lines.values()].filter((l) => l.trim())
}

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].slice(0, 40)

// avoidOf is what the other lines already open with and measure, sent to the AI so lines fixed one by one vary.
export function avoidOf(lines: string[]): { avoid_verbs: string[]; avoid_measures: string[] } {
    return { avoid_verbs: uniq(lines.map(openingVerb).filter((v) => [...v].length > 2)), avoid_measures: uniq(lines.map(measureOf)) }
}

// pickVaried chooses, among proposals that all fix the line, the one repeating least what the other lines use: a new
// verb and a new measure first, then a new verb, then a new measure, else the first.
// With keepVerbOf (the original line of a rule that edits it in place: a figure, the number style, a shorter line),
// the line keeps its own opening verb even when other lines share it: only the measure may vary.
export function pickVaried(options: string[], lines: string[], keepVerbOf?: string): string {
    const verbs = new Set(lines.map(openingVerb))
    const measures = new Set(lines.map(measureOf).filter(Boolean))
    const newVerb = (s: string) => !verbs.has(openingVerb(s))
    const newMeasure = (s: string) => !measureOf(s) || !measures.has(measureOf(s))
    if (keepVerbOf !== undefined) {
        const own = openingVerb(keepVerbOf)
        const same = options.filter((s) => openingVerb(s) === own)
        const pool = same.length ? same : options
        return pool.find(newMeasure) ?? pool[0] ?? ''
    }
    return options.find((s) => newVerb(s) && newMeasure(s)) ?? options.find(newVerb) ?? options.find(newMeasure) ?? options[0] ?? ''
}

// IN_PLACE_RULES fix one part of the line and keep the rest as written, its opening verb included (the AI is told
// the same: ai-api inPlaceGoals). no_first_person is not one: "J'ai développé" must lose its first words.
export const IN_PLACE_RULES = new Set(['quantified_results', 'number_style', 'short_bullets'])
