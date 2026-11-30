import CityPage from '@/components/public/CityPage'
import { listPage } from '@/components/public/offerListPage'

// The open PFE offers of one city (« Stage PFE à Sfax »), with its place on the map; an unknown city is a 404.
const { generateMetadata, Page } = listPage((slug) => ({ city: slug }), CityPage)
export { generateMetadata }
export default Page
