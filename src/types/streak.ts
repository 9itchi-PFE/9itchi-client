// StreakDay is one dot of the week; day is a Tunis calendar day, YYYY-MM-DD.
export type StreakDay = { day: string; lit: boolean }

// Streak is account-api GET /users/me/streak. The server says what makes a day lit (the two lit_min_* values).
export type Streak = {
    current: number
    best: number
    today_lit: boolean
    today_interactions: number
    today_pages: number
    lit_min_interactions: number
    lit_min_pages: number
    // The last 7 Tunis days, oldest first, today last.
    week: StreakDay[]
    week_count: number
    week_goal: number
    // A gap was forgiven inside the current streak during the last 7 days.
    freeze_used: boolean
}
