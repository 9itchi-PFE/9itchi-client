// Limits and accepted files of POST /resumes/upload (resume-api: api.MaxUploadBytes, detectUpload). The server stays the
// judge; these checks only spare a phone a slow upload that would be refused.
export const MAX_UPLOAD = 10 * 1024 * 1024
export const ACCEPT = '.pdf,.docx,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png'
// The camera input only offers pictures the reader takes.
export const PHOTO_ACCEPT = 'image/jpeg,image/png'

const EXT = /\.(pdf|docx|jpe?g|png)$/i
const EXT_BY_TYPE: Record<string, string> = {
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'image/jpeg': '.jpg',
    'image/png': '.png',
}

export type FileProblem = 'empty' | 'type' | 'size'

// cvFileProblem is the plain reason a file would be refused before it is sent, or null.
export function cvFileProblem(file: { name: string; size: number }): FileProblem | null {
    if (file.size === 0) return 'empty'
    if (!EXT.test(file.name)) return 'type'
    if (file.size > MAX_UPLOAD) return 'size'
    return null
}

// withExtension gives a file picked from Drive, WhatsApp or the camera, which can arrive with no extension, the one of
// its type: resume-api reads the file name only.
export function withExtension(file: File): File {
    const ext = EXT_BY_TYPE[file.type]
    if (!ext || EXT.test(file.name)) return file
    const stem = file.name.replace(/\.[^./\\]*$/, '') || 'cv'
    return new File([file], `${stem}${ext}`, { type: file.type, lastModified: file.lastModified })
}

// failureKey is the import message shown for a failed choice or upload (the `full` limit has its own text).
export function failureKey(reason: string): string {
    switch (reason) {
        case 'type':
            return 'errType'
        case 'size':
            return 'errSize'
        case 'empty':
            return 'errEmpty'
        case 'network':
            return 'errNetwork'
        case 'quota':
            return 'errQuota'
        case 'plan':
            return 'errPlan'
        default:
            return 'errFile'
    }
}

export const handoffUrl = (origin: string, path: string) => `${origin.replace(/\/+$/, '')}${path}`

type Nav = {
    share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
    clipboard?: { writeText: (text: string) => Promise<void> }
}
export type HandoffResult = 'shared' | 'copied' | 'cancelled' | 'failed'

// shareOrCopy sends the link through the phone's share sheet, else copies it. Closing the sheet is not a failure.
export async function shareOrCopy(nav: Nav, data: { title: string; text: string; url: string }): Promise<HandoffResult> {
    if (nav.share) {
        try {
            await nav.share(data)
            return 'shared'
        } catch (err) {
            if ((err as { name?: string })?.name === 'AbortError') return 'cancelled'
        }
    }
    try {
        if (!nav.clipboard) return 'failed'
        await nav.clipboard.writeText(data.url)
        return 'copied'
    } catch {
        return 'failed'
    }
}
