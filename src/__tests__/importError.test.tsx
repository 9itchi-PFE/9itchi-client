import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import ImportError from '@/components/resume/import/ImportError'
import fr from '../../messages/fr.json'

const render = (busy?: boolean) =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Tunis">
            <ImportError fileName="cv.pdf" onRetry={() => {}} busy={busy} />
        </NextIntlClientProvider>,
    )

describe('ImportError', () => {
    it('tells the student to retry the same file in a minute when the file was not read', () => {
        expect(render(true)).toContain('Réessaie dans une minute')
    })
    it('leaves the hint out for other failures', () => {
        expect(render()).not.toContain('Réessaie dans une minute')
    })
})
