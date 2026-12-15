'use client'

import { useRef } from 'react'
import MuxPlayer from '@mux/mux-player-react'
import { useQueryClient } from '@tanstack/react-query'
import { tutorialKeys } from '@/hooks/useTutorials'
import TutorialService from '@/services/TutorialService'
import type { ProgressEvent, Tutorial } from '@/types/tutorial'
import { dueHeartbeat, resumeAt } from './progress'

// The player element answers like a <video>.
type Media = Pick<HTMLVideoElement, 'currentTime' | 'duration' | 'ended' | 'paused'>
const media = (e: { target: unknown }) => e.target as Media

// TutorialPlayer plays one Mux video and reports how far the student got. A lost report is not shown: the next one
// carries the position again.
export default function TutorialPlayer({ tutorial }: { tutorial: Tutorial }) {
    const qc = useQueryClient()
    // Where the video started and where the last report was: both fixed for the life of the player.
    const start = useRef(resumeAt(tutorial.position, tutorial.duration))
    const sent = useRef(start.current)
    const report = (event: ProgressEvent, video: Media) => {
        sent.current = video.currentTime
        const duration = Number.isFinite(video.duration) ? video.duration : tutorial.duration
        TutorialService.progress(tutorial.id, { event, current_time: Math.round(video.currentTime), duration: Math.round(duration) })
            // The list shows the new state the next time it is read.
            .then(() => (event === 'heartbeat' || event === 'play' ? undefined : qc.invalidateQueries({ queryKey: tutorialKeys.list })))
            .catch(() => {})
    }
    return (
        <MuxPlayer
            playbackId={tutorial.playback_id}
            streamType="on-demand"
            title={tutorial.title}
            startTime={start.current}
            // Mux Data gets the video, never who watches it.
            metadata={{ video_id: tutorial.id, video_title: tutorial.title }}
            disableCookies
            accentColor="#4B32E0"
            className="aspect-video w-full overflow-hidden rounded-2xl bg-ink"
            onPlay={(e) => report('play', media(e))}
            // The browser fires pause right before ended: one report is enough.
            onPause={(e) => !media(e).ended && report('pause', media(e))}
            onEnded={(e) => report('ended', media(e))}
            onTimeUpdate={(e) => !media(e).paused && dueHeartbeat(media(e).currentTime, sent.current) && report('heartbeat', media(e))}
        />
    )
}
