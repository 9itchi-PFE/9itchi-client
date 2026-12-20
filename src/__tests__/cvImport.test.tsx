import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import { DropHint, LaptopHandoff, PhotoButton } from '@/components/resume/import/PhoneImport'
import { MAX_UPLOAD, cvFileProblem, failureKey, handoffUrl, shareOrCopy, withExtension } from '@/utils/cvImport'
import fr from '../../messages/fr.json'
import en from '../../messages/en.json'
import ar from '../../messages/ar.json'

describe('cvFileProblem', () => {
    it('accepts what resume-api reads, up to its 10 MB limit', () => {
        for (const name of ['cv.pdf', 'CV.DOCX', 'photo.jpg', 'photo.JPEG', 'scan.png']) expect(cvFileProblem({ name, size: MAX_UPLOAD })).toBeNull()
    })
    it('refuses an empty file, an unread format and a file over the limit', () => {
        expect(cvFileProblem({ name: 'cv.pdf', size: 0 })).toBe('empty')
        expect(cvFileProblem({ name: 'cv.doc', size: 10 })).toBe('type')
        expect(cvFileProblem({ name: 'photo.heic', size: 10 })).toBe('type')
        expect(cvFileProblem({ name: 'cv.pdf', size: MAX_UPLOAD + 1 })).toBe('size')
    })
})

describe('withExtension', () => {
    it('adds the extension of the type to a file picked with none', () => {
        expect(withExtension(new File(['x'], 'image', { type: 'image/jpeg' })).name).toBe('image.jpg')
        expect(withExtension(new File(['x'], 'CV (1)', { type: 'application/pdf' })).name).toBe('CV (1).pdf')
    })
    it('replaces an unknown suffix only when the type is known', () => {
        expect(withExtension(new File(['x'], 'cv.bin', { type: 'image/png' })).name).toBe('cv.png')
        expect(withExtension(new File(['x'], 'cv.bin', { type: '' })).name).toBe('cv.bin')
    })
    it('keeps a file that already has a good name', () => {
        const f = new File(['x'], 'cv.pdf', { type: 'application/pdf' })
        expect(withExtension(f)).toBe(f)
    })
})

describe('failureKey', () => {
    it('has a message for every plain reason', () => {
        expect(failureKey('size')).toBe('errSize')
        expect(failureKey('empty')).toBe('errEmpty')
        expect(failureKey('network')).toBe('errNetwork')
        expect(failureKey('type')).toBe('errType')
        expect(failureKey('other')).toBe('errFile')
    })
})

describe('handoffUrl', () => {
    it('joins the origin and the import page', () => {
        expect(handoffUrl('https://9itchi.com/', '/resumes/upload')).toBe('https://9itchi.com/resumes/upload')
    })
})

describe('shareOrCopy', () => {
    const data = { title: 't', text: 'x', url: 'https://9itchi.com/resumes/upload' }
    it('uses the share sheet when there is one', async () => {
        const share = vi.fn().mockResolvedValue(undefined)
        expect(await shareOrCopy({ share }, data)).toBe('shared')
        expect(share).toHaveBeenCalledWith(data)
    })
    it('treats a closed share sheet as no failure and does not copy', async () => {
        const writeText = vi.fn()
        const share = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }))
        expect(await shareOrCopy({ share, clipboard: { writeText } }, data)).toBe('cancelled')
        expect(writeText).not.toHaveBeenCalled()
    })
    it('copies the link without a share sheet, or when sharing fails', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined)
        expect(await shareOrCopy({ clipboard: { writeText } }, data)).toBe('copied')
        expect(writeText).toHaveBeenCalledWith(data.url)
        const share = vi.fn().mockRejectedValue(new Error('NotAllowedError'))
        expect(await shareOrCopy({ share, clipboard: { writeText } }, data)).toBe('copied')
    })
    it('says so when nothing can carry the link', async () => {
        expect(await shareOrCopy({}, data)).toBe('failed')
        expect(await shareOrCopy({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } }, data)).toBe('failed')
    })
})

const page = (node: React.ReactNode, locale: 'fr' | 'en' | 'ar' = 'fr') =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={{ fr, en, ar }[locale]} timeZone="Africa/Tunis">
            {node}
        </NextIntlClientProvider>,
    )

describe('phone import components', () => {
    it('offers the camera with a capture input that only takes pictures', () => {
        const html = page(<PhotoButton onFile={() => {}} busy={false} />)
        expect(html).toContain('capture="environment"')
        expect(html).toContain('accept="image/jpeg,image/png"')
        expect(html).toContain('Prendre mon CV en photo')
    })
    it('names the accepted formats on a phone and keeps the drag and drop wording for computers', () => {
        const html = page(<DropHint />, 'en')
        expect(html).toContain('Tap here to choose your CV: PDF, Word or photo')
        expect(html).toContain('Drop a PDF')
    })
    it('offers to continue on the laptop in every language', () => {
        expect(page(<LaptopHandoff path="/resumes/upload" />)).toContain('M’envoyer le lien')
        expect(page(<LaptopHandoff path="/resumes/upload" />, 'ar')).toContain(ar.import.handoffButton)
    })
})
