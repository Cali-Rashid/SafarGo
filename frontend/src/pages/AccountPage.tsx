import { useState } from 'react'
import { Link } from 'react-router'
import { BadgeCheck, CircleAlert } from 'lucide-react'
import { api, type Enquiry, type Purchase, type SaleClaim } from '../api'
import { BrandGrid, SellerList } from '../components/sellers'
import { Async, Message, Picture, Tabs, useTab, useTitle } from '../components/ui'
import { VehicleGrid } from '../components/vehicles'
import { formatDate } from '../lib/dates'
import { conditionLabel, formatPrice, plural, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { enquiryMessage, whatsappLink } from '../lib/whatsapp'
import { useSession } from '../state/session'

const tabs = [
  { id: 'history', label: 'History' }, { id: 'enquiries', label: 'My enquiries' },
  { id: 'purchases', label: 'Purchases' }, { id: 'recommendations', label: 'Recommendations' }, { id: 'favorites', label: 'Favorites' },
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
      {offer.mode === 'buy'
        ? <Link className="btn btn-primary" to={`/vehicles/${vehicle.id}`}>Continue purchase</Link>
        : e.datesPassed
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
            <p className="lead">Rental enquiries and earlier seller conversations. SafarGo purchase orders appear in Purchases.</p>
            <h2 className="sr-only">Enquiries</h2>
            <ul className="model-list">{list.map((e) => <EnquiryRow key={e.id} enquiry={e} />)}</ul>
          </>
        )
        : <Message title="No enquiries yet" action={browse}>When you contact a seller on WhatsApp, a record is kept here.</Message>}
    </Async>
  )
}

function PurchaseClaimRow({ claim, onChanged }: { claim: SaleClaim; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const respond = async (purchased: boolean) => {
    setBusy(true)
    try { await api.confirmSaleClaim(claim.id, purchased); setError(undefined); onChanged() }
    catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  const status = {
    awaiting_customer: 'Needs your confirmation', verified: 'Verified purchase', disputed: 'Under review', rejected: 'Not verified',
  }[claim.status]
  return (
    <li className={`purchase-row purchase-${claim.status}`}>
      <div className="purchase-symbol" aria-hidden="true">
        {claim.status === 'disputed' || claim.status === 'rejected' ? <CircleAlert /> : <BadgeCheck />}
      </div>
      <div className="purchase-copy">
        <div className="purchase-title"><h3>{claim.vehicleName}</h3><span className={`status ${claim.status === 'verified' ? 'status-approved' : claim.status === 'disputed' || claim.status === 'rejected' ? 'status-rejected' : 'status-pending'}`}>{status}</span></div>
        <p>{claim.sellerName} reported a completed sale on {formatDate(claim.saleDate)}.</p>
        {claim.status === 'awaiting_customer' && <p className="fine-print">Confirm only if you completed this purchase. This is not a payment record.</p>}
        {claim.status === 'verified' && <p className="fine-print">You and the dealership confirmed the offline sale. SafarGo did not process or verify payment.</p>}
        {(claim.status === 'disputed' || claim.status === 'rejected') && <p className="fine-print">This claim does not grant review access.</p>}
        {error && <p className="notice notice-error" role="alert">{error}</p>}
      </div>
      {claim.status === 'awaiting_customer' ? (
        <div className="row purchase-actions">
          <button className="btn btn-primary" disabled={busy} onClick={() => respond(true)}>Confirm purchase</button>
          <button className="link-btn" disabled={busy} onClick={() => respond(false)}>Report an issue</button>
        </div>
      ) : claim.status === 'verified' ? <Link className="btn" to={`/vehicles/${claim.vehicleId}`}>Review car</Link> : null}
    </li>
  )
}

function OrderRow({ purchase }: { purchase: Purchase }) {
  return (
    <li className="order-row">
      <Picture src={purchase.vehicle.images[0]} alt="" fallback="Vehicle" />
      <div className="order-main">
        <div className="order-heading"><h3><Link to={`/vehicles/${purchase.vehicleId}`}>{vehicleName(purchase.vehicle)}</Link></h3><span className="status status-approved">Order placed</span></div>
        <p>{purchase.seller.name} · Order {purchase.id}</p>
        <p className="fine-print">{formatDate(purchase.createdAt)} · Demo payment approved</p>
      </div>
      <strong className="order-amount">{formatPrice(purchase.amount)}</strong>
      <Link className="btn" to={`/vehicles/${purchase.vehicleId}`}>View car</Link>
    </li>
  )
}

function PurchasesTab() {
  const state = useAsync(async () => {
    const [orders, claims] = await Promise.all([api.purchases(), api.saleClaims()])
    return { orders, claims }
  }, [])
  return (
    <Async state={state}>
      {({ orders, claims }) => !orders.length && !claims.length
        ? <Message title="Your garage is ready" action={browse}>Complete checkout on any car to keep your order and purchase details together here.</Message>
        : <div className="purchase-dashboard">
          {orders.length > 0 && <section className="account-panel order-panel"><header className="section-head"><div><h2>Orders</h2><p className="lead">Your purchases, kept in one place.</p></div><span className="order-count">{orders.length.toString().padStart(2, '0')}</span></header><ul className="order-list">{orders.map((purchase) => <OrderRow key={purchase.id} purchase={purchase} />)}</ul></section>}
          {!!claims.length && <section className="account-panel purchase-section"><header className="section-head"><div><h2>Sale confirmations</h2><p className="lead">Confirm completed purchases made with a dealership so your verified-buyer review is unlocked.</p></div></header><ul className="sale-list">{claims.map((claim) => <PurchaseClaimRow key={claim.id} claim={claim} onChanged={state.reload} />)}</ul></section>}
        </div>}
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
  const { isFavorite } = useSession()
  const state = useAsync(() => api.favorites(), [])
  return (
    <Async state={state}>
      {(saved) => {
        const vehicles = saved.vehicles.filter((v) => isFavorite('vehicle', v.id))
        const brands = saved.brands.filter((b) => isFavorite('brand', b.id))
        const sellers = saved.sellers.filter((s) => isFavorite('seller', s.id))
        if (!vehicles.length && !brands.length && !sellers.length) {
          return <Message title="No favorites yet" action={browse}>Use the heart on any car, brand, dealership or rental agency to save it.</Message>
        }
        return (
          <>
            {vehicles.length > 0 && <section><h2>Cars</h2><VehicleGrid vehicles={vehicles} /></section>}
            {brands.length > 0 && <section><h2>Brands</h2><BrandGrid brands={brands} /></section>}
            {sellers.length > 0 && <section><h2>Dealerships and rental agencies</h2><SellerList sellers={sellers} /></section>}
          </>
        )
      }}
    </Async>
  )
}

export function AccountPage() {
  const user = useSession().user!
  const tab = useTab(tabs)
  useTitle('Your profile')
  return (
    <div className="account-screen">
      <header className="account-hero">
        <div className="account-hero-copy"><h1>Your next chapter starts here.</h1><p>Welcome back, {user.name.split(' ')[0]}. Your cars, orders and saved finds are all together.</p><div className="account-hero-links"><Link className="btn btn-primary" to="/search">Explore cars</Link><Link className="account-text-link" to="/settings">Manage profile <span aria-hidden="true">↗</span></Link></div></div>
        <div className="account-profile-card"><div className="account-profile-top"><Picture src={user.avatarUrl} alt="" fallback={user.name[0]} className="avatar account-avatar" /><span className="profile-live-mark" aria-hidden="true" /></div><div className="account-identity"><h2>{user.name}</h2><p>{user.email}</p><div className="account-profile-details"><span>{user.phone || 'Phone not added'}</span><span>{user.address || 'Address not added'}</span></div></div><Link className="profile-edit-link" to="/settings" aria-label="Edit your profile">Edit profile <span aria-hidden="true">↗</span></Link></div>
      </header>
      <Tabs tabs={tabs} active={tab} label="Profile sections" />
      {tab === 'history' && <HistoryTab />}
      {tab === 'enquiries' && <EnquiriesTab />}
      {tab === 'purchases' && <PurchasesTab />}
      {tab === 'recommendations' && <RecommendationsTab />}
      {tab === 'favorites' && <FavoritesTab />}
    </div>
  )
}
