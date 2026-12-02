import StatsScreen from '@/components/admin/StatsScreen'
import { trafficUrl } from '@/lib/traffic'

// Read at each request: UMAMI_SHARE_URL is set on the server, never frozen by a build.
export const dynamic = 'force-dynamic'

export default function Page() {
    return <StatsScreen trafficUrl={trafficUrl(process.env.UMAMI_SHARE_URL)} />
}
