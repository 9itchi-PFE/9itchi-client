import { describe, expect, it } from 'vitest'
import { CV_REASONS, reasonCodes } from '@/components/admin/cvReasons'
import { importFailure } from '@/utils/cvImport'
import fr from '../../messages/fr.json'

describe('cvReasons', () => {
    it('splits a reason in the order the readings failed', () => {
        expect(reasonCodes('extract_no_text>ai_unavailable')).toEqual(['extract_no_text', 'ai_unavailable'])
        expect(reasonCodes('ai_unavailable')).toEqual(['ai_unavailable'])
    })
    it('treats a missing reason as one empty code (failures kept before reasons were recorded)', () => {
        expect(reasonCodes('')).toEqual([''])
        expect(reasonCodes(undefined)).toEqual([''])
    })
    it('has a message for every reason, and every code the student page knows', () => {
        for (const code of CV_REASONS) expect(fr.admin).toHaveProperty(`cvReason_${code}`)
        for (const code of CV_REASONS) expect(importFailure(code, 'pdf').reason).not.toBe('unknown')
    })
})
