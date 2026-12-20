'use client'

import { useEffect } from 'react'
import { rememberFirstTouch } from '@/lib/attribution'

// FirstTouchCapture keeps where the visitor first came from (see lib/attribution). It renders nothing.
export default function FirstTouchCapture() {
    useEffect(() => {
        rememberFirstTouch()
    }, [])
    return null
}
