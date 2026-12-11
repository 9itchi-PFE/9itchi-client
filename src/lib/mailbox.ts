import type { GmailStatus, MailProvider } from '@/types/application'

const names: Record<MailProvider, string> = { google: 'Gmail', microsoft: 'Outlook' }

// mailboxName is the mailbox the student sends from; a connection made before Outlook existed has no provider: it is Gmail.
export const mailboxName = (s?: GmailStatus) => names[s?.provider ?? 'google']
