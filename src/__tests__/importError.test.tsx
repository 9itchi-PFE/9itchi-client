import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import ImportError from '@/components/resume/import/ImportError'
import { cvFileFormat, importFailure } from '@/utils/cvImport'
import fr from '../../messages/fr.json'
import en from '../../messages/en.json'
import ar from '../../messages/ar.json'

const render = (fileName: string, parseError?: string, props: Partial<Parameters<typeof ImportError>[0]> = {}, messages: typeof fr = fr, locale = 'fr') =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Tunis">
            <ImportError fileName={fileName} parseError={parseError} onRetry={() => {}} onBlank={() => {}} {...props} />
        </NextIntlClientProvider>,
    )

describe('cvFileFormat', () => {
    it('tells PDF, Word and pictures apart', () => {
        expect(cvFileFormat('CV.PDF')).toBe('pdf')
        expect(cvFileFormat('cv.docx')).toBe('word')
        expect(cvFileFormat('photo.JPEG')).toBe('image')
        expect(cvFileFormat('scan.png')).toBe('image')
        expect(cvFileFormat('cv')).toBe('other')
    })
})

describe('importFailure', () => {
    it('says a PDF without readable text needs a photo or another PDF', () => {
        for (const code of ['extract_no_text', 'extract_unreadable', 'text_garbled']) {
            expect(importFailure(code, 'pdf')).toEqual({ reason: 'unreadable_text', key: 'errNoText' })
        }
    })
    it('says a problem on our side is temporary', () => {
        for (const code of ['ai_unavailable', 'store_failed', 'encode_failed']) {
            expect(importFailure(code, 'pdf')).toEqual({ reason: 'temporary', key: 'errTemporary' })
        }
    })
    it('says a file with no CV content is not a CV', () => {
        expect(importFailure('ai_no_cv_content', 'pdf')).toEqual({ reason: 'not_cv', key: 'errNotCv' })
    })
    it('keeps the generic message for a refusal', () => {
        expect(importFailure('ai_rejected', 'pdf')).toEqual({ reason: 'rejected', key: 'errLead' })
    })
    it('reads the page reason of a combined code for a PDF', () => {
        expect(importFailure('extract_no_text>ai_unavailable', 'pdf').reason).toBe('temporary')
        expect(importFailure('text_garbled>ai_no_cv_content', 'pdf').reason).toBe('not_cv')
        expect(importFailure('ai_no_cv_content>ai_rejected', 'pdf').reason).toBe('rejected')
        expect(importFailure('extract_unreadable>store_failed', 'pdf').reason).toBe('temporary')
    })
    it('falls back to the generic message for an unknown or absent code', () => {
        expect(importFailure('something_new', 'pdf').reason).toBe('unknown')
        expect(importFailure('a>b', 'pdf').reason).toBe('unknown')
        expect(importFailure(undefined, 'pdf')).toEqual({ reason: 'unknown', key: 'errLead' })
        expect(importFailure('', 'image').reason).toBe('unknown')
    })
    it('has no photo advice for a Word file, which has no page reading either', () => {
        expect(importFailure('extract_no_text', 'word').reason).toBe('unknown')
        expect(importFailure('text_garbled', 'word').reason).toBe('unknown')
        expect(importFailure('ai_unavailable', 'word').reason).toBe('temporary')
    })
})

describe('ImportError', () => {
    it('explains an unreadable PDF and offers the photo and writing it', () => {
        const html = render('cv.pdf', 'extract_no_text', { onPhoto: () => {} })
        expect(html).toContain('lire le texte de ce PDF')
        expect(html).toContain('cv-photo-input')
        expect(html).toContain('Essayer un autre fichier')
        expect(html).toContain('Partir d’un CV vierge')
        expect(html).not.toContain('Réessaie dans une minute avec le même fichier')
        expect(html).not.toContain('extract_no_text')
    })
    it('says a temporary problem is not the file, with a retry', () => {
        const html = render('cv.pdf', 'ai_unavailable')
        expect(html).toContain('ton fichier n’y est pour rien')
        expect(html).toContain('Réessayer')
        expect(html).not.toContain('cv-photo-input')
    })
    it('says the file is not a CV', () => {
        expect(render('lettre.pdf', 'ai_no_cv_content')).toContain('ne ressemble pas à un CV')
    })
    it('uses the page reason of a combined code, never the raw code', () => {
        const html = render('cv.pdf', 'extract_no_text>ai_unavailable')
        expect(html).toContain('ton fichier n’y est pour rien')
        expect(html).not.toContain('extract_no_text')
        expect(html).not.toContain('ai_unavailable')
    })
    it('keeps the generic card with the retry hint when the code is unknown or absent', () => {
        for (const code of [undefined, 'whatever']) {
            const html = render('cv.pdf', code)
            expect(html).toContain('Réessaie dans une minute avec le même fichier')
            expect(html).toContain('Le PDF a un mot de passe')
            expect(html).not.toContain('enregistre ton CV en PDF')
        }
    })
    it('keeps the generic card for a refusal, without the busy hint', () => {
        const html = render('cv.pdf', 'ai_rejected')
        expect(html).toContain('Le PDF a un mot de passe')
        expect(html).not.toContain('Réessaie dans une minute avec le même fichier')
    })
    it('hints at saving as PDF for a Word file', () => {
        const html = render('cv.docx', 'extract_no_text')
        expect(html).toContain('enregistre ton CV en PDF')
        expect(html).not.toContain('cv-photo-input')
    })
    it('leaves writing it out when the student cannot write', () => {
        expect(render('cv.pdf', 'extract_no_text', { onBlank: undefined })).not.toContain('Partir d’un CV vierge')
    })
    it('has the messages in every language', () => {
        for (const [messages, locale] of [
            [en, 'en'],
            [ar, 'ar'],
        ] as const) {
            expect(render('cv.pdf', 'extract_no_text', {}, messages as unknown as typeof fr, locale)).toContain(messages.import.errNoText.slice(0, 30))
            expect(render('cv.pdf', 'ai_unavailable', {}, messages as unknown as typeof fr, locale)).toContain(messages.import.errTemporary.slice(0, 20))
        }
    })
})
