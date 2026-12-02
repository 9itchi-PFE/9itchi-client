import { describe, expect, it } from 'vitest'
import { avoidOf, measureOf, openingVerb, otherLines, pickVaried } from '@/components/resume/check/variety'
import type { ResumeContent } from '@/types/resume'

describe('variety', () => {
    it('reads the opening verb and the measure of a line', () => {
        expect(openingVerb('- Développé un portail')).toBe('développé')
        expect(measureOf('Développé un portail pour [NOMBRE] utilisateurs')).toBe('utilisateurs')
        expect(measureOf('Réduit la latence de 30 % sur 2 services')).toBe('%')
        expect(measureOf('Built a portal')).toBe('')
    })

    it('lists the other lines, a received proposal standing for its line', () => {
        const content = {
            experience: [{ description: ['Développé A', 'Développé B'] }],
            projects: [{ description: ['Conçu C'] }],
        } as unknown as ResumeContent
        const lines = otherLines(content, new Map([['experience[0].description[1]', 'Automatisé B pour [NOMBRE] tests']]), 'experience[0].description[0]')
        expect(lines).toEqual(['Automatisé B pour [NOMBRE] tests', 'Conçu C'])
        expect(avoidOf(lines)).toEqual({ avoid_verbs: ['automatisé', 'conçu'], avoid_measures: ['tests'] })
    })

    it('prefers a proposal with a new verb and a new measure', () => {
        const lines = ['Développé un portail pour [NOMBRE] utilisateurs', 'Conçu une API']
        const options = [
            'Développé un script pour [NOMBRE] utilisateurs',
            'Conçu un script pour [NOMBRE] instances',
            'Automatisé le lancement de [NOMBRE] instances AWS',
        ]
        expect(pickVaried(options, lines)).toBe('Automatisé le lancement de [NOMBRE] instances AWS')
        expect(pickVaried(['Développé X', 'Conçu Y'], lines)).toBe('Développé X')
        expect(pickVaried([], lines)).toBe('')
    })

    it('keeps the line’s own verb for a rule that edits it in place, varying only the measure', () => {
        const original = 'Conçu un pipeline CI/CD multi-stage avec GitLab CI pour une application web de gestion hôtelière.'
        const lines = ['Conçu et configuré un pipeline avec GitHub Actions pour [NOMBRE] environnements', 'Conteneurisé l’application avec Docker']
        const options = [
            'Généré un pipeline CI/CD multi-stage avec GitLab CI pour une application web de gestion hôtelière en [NOMBRE] étapes',
            'Conçu un pipeline CI/CD multi-stage avec GitLab CI pour [NOMBRE] environnements de gestion hôtelière',
            'Conçu un pipeline CI/CD multi-stage avec GitLab CI en [NOMBRE] étapes pour une application web de gestion hôtelière',
        ]
        expect(pickVaried(options, lines, original)).toBe(options[2])
        expect(pickVaried(options, lines), 'a free rewrite still prefers a new verb').toBe(options[0])
        expect(pickVaried([options[0]], lines, original), 'no proposal keeps it: the first is offered').toBe(options[0])
    })
})
