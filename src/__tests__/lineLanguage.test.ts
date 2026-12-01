import { describe, expect, it } from 'vitest'
import { lineLanguage } from '@/components/resume/check/lineLanguage'

describe('lineLanguage', () => {
    it('reads an English line on a French CV as English', () => {
        expect(lineLanguage('Developed Ansible and Terraform scripts that launched AWS instances on demand.', 'fr')).toBe('en')
        expect(lineLanguage('Secured backend-frontend communication with JWT authentication.', 'fr')).toBe('en')
    })
    it('reads a French line on an English CV as French', () => {
        expect(lineLanguage('Développé un portail pour les marchands avec React.', 'en')).toBe('fr')
        expect(lineLanguage("Mis en place l'intégration continue des services.", 'en')).toBe('fr')
    })
    it('reads Arabic script as Arabic', () => {
        expect(lineLanguage('طوّرت تطبيقًا لإدارة المخزون باستعمال React', 'fr')).toBe('ar')
    })
    it('keeps the CV language when the line does not tell', () => {
        expect(lineLanguage('React, Node.js, AWS', 'fr')).toBe('fr')
        expect(lineLanguage('2024', 'en')).toBe('en')
    })
})
