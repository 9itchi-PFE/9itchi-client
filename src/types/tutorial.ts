export type Tutorial = {
    id: string
    title: string
    description: string
    // Seconds.
    duration: number
    // Mux public playback id.
    playback_id: string
    // Where the student stopped, and the furthest they got (0 to 100).
    position: number
    percent: number
    completed: boolean
}

// welcome: the video to pop up; null once this student closed it, or when the team has not chosen one.
export type TutorialList = { items: Tutorial[]; welcome: string | null }

export type ProgressEvent = 'play' | 'pause' | 'heartbeat' | 'ended'
export type Progress = { event: ProgressEvent; current_time: number; duration: number }

export type AdminTutorial = {
    id: string
    title: string
    description: string
    duration: number
    status: 'draft' | 'published'
    welcome: boolean
    plays: number
    completions: number
    // Mux is still preparing the file: it cannot be watched yet.
    processing: boolean
    // Mux gave up on the file.
    failed: boolean
}

export type TutorialEdit = { title: string; description: string; status: AdminTutorial['status']; welcome: boolean }
