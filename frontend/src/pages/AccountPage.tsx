import { Link } from 'react-router'
import { api, type Enquiry } from '../api'
import { BrandGrid } from '../components/sellers'
import { Async, Message, Picture, Tabs, useTab, useTitle } from '../components/ui'
import { VehicleGrid } from '../components/vehicles'
import { formatDate } from '../lib/dates'
import { conditionLabel, formatPrice, plural, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { enquiryMessage, whatsappLink } from '../lib/whatsapp'
import { useSession } from '../state/session'

const tabs = [
  { id: 'history', label: 'History' }, { id: 'enquiries', label: 'My enquiries' },
  { id: 'recommendations', label: 'Recommendations' }, { id: 'favorites', label: 'Favorites' },
] as const

const browse = <Link className="btn btn-primary" to="/search">Browse vehicles</Link>

function HistoryTab() {
  const state = useAsync(() => api.history(), [])
  return (
    <Async state={state}>
      {({ vehicles, brands }) => !vehicles.length && !brands.length
        ? <Message title="No history yet" action={browse}>Vehicles and brands you open will be listed here.</Message>
        : (
          <>
            {vehicles.length > 0 && <section><h2>Viewed vehicles</h2><VehicleGrid vehicles={vehicles} /></section>}
            {brands.length > 0 && <section><h2>Viewed brands</h2><BrandGrid brands={brands} /></section>}
          </>
        )}
    </Async>
  )
}

function EnquiryRow({ enquiry: e }: { enquiry: Enquiry }) {
  const { offer, vehicle } = e
  const rental = e.startDate && e.days ? { startDate: e.startDate, days: e.days } : undefined
  return (
    <li>
      <Picture src={vehicle.images[0]} alt="" fallback="No photo yet" />
      <div>
        <h3><Link to={`/vehicles/${vehicle.id}`}>{vehicleName(vehicle)}</Link></h3>
        <p>{offer.mode === 'rent' ? 'Rent' : `Buy, ${conditionLabel[offer.condition].toLowerCase()}`} from <Link to={`/sellers/${offer.sellerId}`}>{offer.seller.name}</Link></p>
        {rental && <p>{formatDate(rental.startDate)} to {formatDate(e.returnDate!)} ({plural(rental.days, 'day')})</p>}
        <p>{e.datesPassed && <span className="status status-rejected">Dates have passed</span>} Asked on {formatDate(e.createdAt)}</p>
      </div>
      <p className="prices"><span><strong>{formatPrice(offer.price)}</strong>{offer.mode === 'rent' && '/day'}</span></p>
      {e.datesPassed
        ? <Link className="btn" to={`/vehicles/${vehicle.id}`}>Choose new dates</Link>
        : <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(offer.seller.whatsapp, enquiryMessage(vehicle, offer, `${location.origin}/vehicles/${vehicle.id}`, rental))}>Open chat</a>}
    </li>
  )
}

function EnquiriesTab() {
  const state = useAsync(() => api.enquiries(), [])
  return (
    <Async state={state}>
      {(list) => list.length
        ? (
          <>
            <p className="lead">Sellers you contacted on WhatsApp. SafarGo does not see what you agree with them, so check the chat for the latest.</p>
            <h2 className="sr-only">Enquiries</h2>
            <ul className="model-list">{list.map((e) => <EnquiryRow key={e.id} enquiry={e} />)}</ul>
          </>
        )
        : <Message title="No enquiries yet" action={browse}>When you contact a seller on WhatsApp, a record is kept here.</Message>}
    </Async>
  )
}

function RecommendationsTab() {
  const state = useAsync(() => api.recommendations(), [])
  return (
    <Async state={state}>
      {({ basedOn, vehicles }) => vehicles.length
        ? <><p className="lead">Based on your searches: {basedOn.join(', ')}</p><h2 className="sr-only">Recommended vehicles</h2><VehicleGrid vehicles={vehicles} /></>
        : <Message title="No recommendations yet" action={browse}>Search for a car and matching vehicles will appear here.</Message>}
    </Async>
  )
}

function FavoritesTab() {
  const { favorites } = useSession()
  const state = useAsync(() => api.favorites(), [])
  return (
    <Async state={state}>
      {(list) => {
        const saved = list.filter((v) => favorites.has(v.id))
        return saved.length ? <><h2 className="sr-only">Saved vehicles</h2><VehicleGrid vehicles={saved} /></> : <Message title="No favorites yet" action={browse}>Use the heart on any vehicle to save it.</Message>
      }}
    </Async>
  )
}

export function AccountPage() {
  const user = useSession().user!
  const tab = useTab(tabs)
  useTitle('Your profile')
  return (
    <>
      <header className="profile-head">
        <Picture src={user.avatarUrl} alt="" fallback={user.name[0]} className="avatar" />
        <div><h1>{user.name}</h1><p>{user.address || 'No address added'}</p><p>{user.phone || 'No phone number added'}</p></div>
        <Link className="btn" to="/settings">Edit profile</Link>
      </header>
      <Tabs tabs={tabs} active={tab} label="Profile sections" />
      {tab === 'history' && <HistoryTab />}
      {tab === 'enquiries' && <EnquiriesTab />}
      {tab === 'recommendations' && <RecommendationsTab />}
      {tab === 'favorites' && <FavoritesTab />}
    </>
  )
}
