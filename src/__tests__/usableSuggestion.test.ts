import { describe, expect, it } from 'vitest'
import { badNumberStyle, passesRule, startsWithPastVerb, usableSuggestion } from '@/components/resume/check/usableSuggestion'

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
    it('never offers a proposal that raises another point', () => {
        expect(usableSuggestion(['I built a C++ alert module.', 'Built a C++ alert module.'], was, 'short_bullets')).toBe('Built a C++ alert module.')
        expect(usableSuggestion(['I built a C++ alert module.'], was, 'short_bullets')).toBe('')
    })
    it('keeps the figures of the line', () => {
        const long =
            'Designed a SessionManager component (UML-modeled) in the USI/UPP plugins, replacing a failure mode with 99% automatic recovery in production.'
        const words = 'Designed a SessionManager in USI/UPP plugins, achieving ninety-nine percent automatic recovery in production'
        expect(usableSuggestion([words, 'Designed a SessionManager with 99% automatic recovery in production.'], long, 'short_bullets')).toBe(
            'Designed a SessionManager with 99% automatic recovery in production.',
        )
        expect(usableSuggestion([words], long, 'short_bullets')).toBe('')
        // The number style may write a small count in words, never a large figure.
        expect(usableSuggestion(['Led four developers on 15 bugs.'], 'Led 4 developers on 15 bugs.', 'number_style')).toBe('Led four developers on 15 bugs.')
        expect(usableSuggestion(['Led four developers on fifteen bugs.'], 'Led 4 developers on 15 bugs.', 'number_style')).toBe('')
    })
    it('reads a small figure with a unit as a measure', () => {
        expect(badNumberStyle('Reduced UPP plugin latency from 2 sec to under 100 ms')).toBe(false)
        expect(badNumberStyle('Stage de 6 mois')).toBe(false)
        expect(badNumberStyle('Led 3 developers')).toBe(true)
        expect(badNumberStyle('reaching ninety-nine percent')).toBe(true)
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
