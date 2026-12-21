// The reasons resume-api keeps in resumes.parse_error (messages `admin.cvReason_<code>`).
export const CV_REASONS = [
    'extract_no_text',
    'extract_unreadable',
    'text_garbled',
    'ai_unavailable',
    'ai_no_cv_content',
    'ai_rejected',
    'store_failed',
    'encode_failed',
]

// reasonCodes splits a parse_error ("<text reason>><pages reason>" when the page reading of a PDF failed too) into its
// codes, in the order they happened. An empty reason (failures kept before the reason was recorded) is [''].
export const reasonCodes = (reason: string | undefined) => (reason ?? '').split('>')
