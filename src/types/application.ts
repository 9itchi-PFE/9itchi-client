// email-api: applications, the emails behind them and the Gmail connection.

export type EmailStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed' | 'cancelled'

export type EmailBrief = { id: string; recipient: string; subject: string; status: EmailStatus; scheduled_at: string | null; sent_at: string | null }

// letter_filename is the cover letter's file name stem (null: the default); attach_letter false: no letter PDF.
export type Email = EmailBrief & {
    job_id: string | null
    resume_id: string | null
    body: string
    created_at: string
    letter_filename?: string | null
    attach_letter?: boolean
    letter_language?: LetterLanguage | null
}

// AttachmentNames are the files an email will carry (GET /emails/attachment-names): cv_filename '' without a CV;
// letter_filename is a stem, the client adds .pdf.
export type AttachmentNames = { cv_filename: string; letter_filename: string }

// LetterFields go with a send: the cover letter's file name (stem), whether it is attached and the letter's language.
export type LetterFields = { letter_filename?: string; attach_letter?: boolean; language?: LetterLanguage }

// Allowance is what the plan lets the student send through 9itchi. plan: the CV built in 9itchi, limit per month;
// original: no subscription, the imported file, limit over the life of the account; none: nothing. limit null: none.
export type Allowance = { mode: 'plan' | 'original' | 'none'; limit: number | null; used: number }

export type MatchLevel = 'strong' | 'good' | 'partial' | 'weak'
// JobMatch is the AI's reading of how well the CV fits an offer (email-api), with the plan's analyses this month.
export type JobMatch = {
    score: number
    level: MatchLevel
    strengths: string[]
    gaps: string[]
    advice: string
    // keywords of the offer the CV shows or lacks, in the offer's order; absent or empty on analyses made before.
    keywords?: { matched: string[]; missing: string[] }
    keyword_coverage?: number
    created_at: string
    limit: number | null
    used: number
    // origin: a full analysis, or a quick score of the offers list (no advice: the full analysis can still be asked).
    origin?: 'analysis' | 'score'
}
export type MatchInput = { job_id: string; resume_id: string; language: 'fr' | 'en' | 'ar' }

// Quick AI scores of the offers list (email-api /applications/scores). quota: the day's scores are used up.
export type ScoreStatus = 'ok' | 'cached' | 'quota' | 'error'
export type ScoreItem = { job_id: string; score: number; level: MatchLevel; reasons: string[]; status: ScoreStatus }
export type ScoreInput = { resume_id: string; language: 'fr' | 'en' | 'ar'; job_ids: string[] }
// allowance is the plan's AI scores today (limit null: no limit); only the POST answers it.
export type ScoreList = { items: ScoreItem[]; allowance?: { limit: number | null; used: number } }

// failed is only shown: a scheduled application whose email could not leave.
export type ApplicationStatus = 'scheduled' | 'sent' | 'opened' | 'replied' | 'withdrawn' | 'closed' | 'failed'

// gmail: sent by 9itchi from the student's Gmail; self: the student applied on another site or from their mailbox.
export type Via = 'gmail' | 'self'

export type Application = {
    id: string
    job_id: string
    email_id: string | null
    status: ApplicationStatus
    job_title: string
    company: string
    via: Via
    email: EmailBrief | null
    // follow_up_sent_at is when the follow-up (« relance ») left; null or absent when none was sent.
    follow_up_sent_at?: string | null
    created_at: string
    updated_at: string
}

export type FollowUpDraftInput = { language: LetterLanguage; tone?: Tone; fresh?: boolean }

export type ApplicationList = { items: Application[] }

export type ApplyInput = LetterFields & { job_id: string; resume_id?: string; via?: Via; to?: string; subject?: string; body?: string; scheduled_at?: string }

export type Tone = 'formal' | 'friendly'
export type LetterLanguage = 'fr' | 'en' | 'ar'

// fresh asks for a new letter (« Réécrire »); otherwise the last one written for the same offer and CV comes back.
export type DraftInput = { job_id: string; resume_id?: string; language: LetterLanguage; tone: Tone; fresh?: boolean }
export type Draft = { subject: string; body: string; limit: number | null; used: number }

// MailProvider is the mailbox a student sends from: Gmail (google) or Outlook (microsoft). One at a time.
export type MailProvider = 'google' | 'microsoft'
export type GmailStatus = { connected: boolean; provider?: MailProvider; email?: string; connected_at?: string }

// tracker-api: when the recruiter's mail client loaded the email.
export type EmailStats = { sent_at: string; first_open_at: string | null; last_open_at: string | null; open_count: number }
