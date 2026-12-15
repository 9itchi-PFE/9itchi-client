import WatchScreen from '@/components/tutorials/WatchScreen'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    return <WatchScreen id={id} />
}
