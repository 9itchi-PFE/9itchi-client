type Lang = 'fr' | 'en' | 'ar'

const FR = new Set(['le', 'la', 'les', 'des', 'du', 'de', 'et', 'pour', 'avec', 'une', 'un', 'en', 'au', 'aux', 'sur', 'dans', 'par', 'mise', 'mis', 'plus'])
const EN = new Set(['the', 'and', 'for', 'with', 'of', 'to', 'an', 'on', 'in', 'by', 'from', 'using', 'that', 'when', 'into', 'at', 'as', 'their', 'over'])

// lineLanguage is the language a CV line is written in, so the AI answers in that language even when the CV is set
// to another one; the CV's language when the line says too little to tell.
export function lineLanguage(text: string, fallback: Lang): Lang {
    const letters = text.match(/\p{L}/gu) ?? []
    if (!letters.length) return fallback
    const arabic = letters.filter((c) => /\p{Script=Arabic}/u.test(c)).length
    if (arabic / letters.length > 0.3) return 'ar'
    const words = text.toLowerCase().match(/[\p{L}']+/gu) ?? []
    let fr = /[éèêàçùûôîœ]/i.test(text) ? 2 : 0
    let en = 0
    for (const w of words) {
        if (FR.has(w) || /^(l|d|j|qu)'/.test(w)) fr++
        if (EN.has(w)) en++
    }
    if (fr === en) return fallback
    return fr > en ? 'fr' : 'en'
}
