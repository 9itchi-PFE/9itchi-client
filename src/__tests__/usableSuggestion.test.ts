import { describe, expect, it } from 'vitest'
import { passesRule, startsWithPastVerb, usableSuggestion } from '@/components/resume/check/usableSuggestion'

const was = 'Developed a C++ module to alert on expiring certificates.'

describe('usableSuggestion', () => {
    it('skips a proposal that is the line as it is', () => {
        expect(usableSuggestion([` ${was} `, 'Built a C++ alert module.'], was, 'action_verbs')).toBe('Built a C++ alert module.')
        expect(usableSuggestion([was], was, 'action_verbs')).toBe('')
    })
    it('needs a figure or a mark when the check asks for one', () => {
        expect(usableSuggestion(['Built a C++ alert module.', 'Built a C++ module alerting on [NUMBER] terminals.'], was, 'quantified_results')).toBe(
            'Built a C++ module alerting on [NUMBER] terminals.',
        )
        expect(usableSuggestion(['Cut shutdowns by 30 %.'], was, 'quantified_results')).toBe('Cut shutdowns by 30 %.')
        expect(usableSuggestion(['Built a C++ alert module.'], was, 'quantified_results')).toBe('')
    })
    it('drops a proposal still longer than two lines', () => {
        const long = 'Built ' + 'a'.repeat(200)
        expect(usableSuggestion([long, 'Built a C++ alert module.'], was, 'short_bullets')).toBe('Built a C++ alert module.')
        expect(usableSuggestion([long], was, 'short_bullets')).toBe('')
    })
    it('prefers a proposal that raises no other point', () => {
        expect(usableSuggestion(['I built a C++ alert module.', 'Built a C++ alert module.'], was, 'short_bullets')).toBe('Built a C++ alert module.')
        expect(usableSuggestion(['I built a C++ alert module.'], was, 'short_bullets')).toBe('I built a C++ alert module.')
    })
    it('mirrors the line rules of resume-api', () => {
        expect(startsWithPastVerb('Développé une API')).toBe(true)
        expect(startsWithPastVerb('Conçu une API')).toBe(true)
        expect(startsWithPastVerb('Développer une API')).toBe(false)
        expect(passesRule('no_first_person', 'Conçu mon API')).toBe(false)
        expect(passesRule('number_style', 'Encadré 4 développeurs')).toBe(false)
        expect(passesRule('number_style', 'Encadré quatre développeurs')).toBe(true)
        expect(passesRule('summary', 'trop court', 'summary')).toBe(false)
    })
})
