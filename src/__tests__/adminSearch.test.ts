import { describe, expect, it } from 'vitest'
import { fold, matches } from '@/components/admin/search'

describe('the admin searches', () => {
    it('ignore case, accents and repeated spaces', () => {
        expect(fold('  Société   GÉNÉRALE ')).toBe('societe generale')
        expect(matches('societe gen', 'Société Générale')).toBe(true)
        expect(matches('ENIT', null, 'École nationale d’ingénieurs de Tunis', 'enit')).toBe(true)
    })

    it('keep everything while nothing is typed, and nothing that does not match', () => {
        expect(matches('  ', 'anything')).toBe(true)
        expect(matches('vermeg', 'Telnet', undefined)).toBe(false)
    })

    it('read Arabic as it is written', () => {
        expect(matches('تونس', 'المدرسة الوطنية للمهندسين بتونس')).toBe(true)
    })
})
