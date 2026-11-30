import CompanyPage from '@/components/public/CompanyPage'
import { listPage } from '@/components/public/offerListPage'

// The open PFE topics of one company (« Stage PFE chez SOPAL ») with its PFE book; an unknown company is a 404.
const { generateMetadata, Page } = listPage((slug) => ({ company: slug }), CompanyPage)
export { generateMetadata }
export default Page
