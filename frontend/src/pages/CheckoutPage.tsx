import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { api, type Purchase, type VehicleDetail } from '../api'
import { Async, Field, Message, Picture, useTitle } from '../components/ui'
import { conditionLabel, formatKm, formatPrice, vehicleName } from '../lib/format'
import { useAsync } from '../lib/useAsync'

type CardForm = { name: string; number: string; expiry: string; cvc: string }

function Progress({ complete = false }: { complete?: boolean }) {
  return <ol className="checkout-progress" aria-label="Checkout progress">
    <li className="is-complete"><span><Check /></span><small>Review</small></li>
    <li className={complete ? 'is-complete' : 'is-current'}><span>{complete ? <Check /> : '2'}</span><small>Payment</small></li>
    <li className={complete ? 'is-current' : ''}><span>{complete ? '3' : '3'}</span><small>Complete</small></li>
  </ol>
}

function PurchaseComplete({ purchase, onVehicle }: { purchase: Purchase; onVehicle: string }) {
  return <section className="checkout-success" aria-live="polite">
    <span className="success-icon"><Check /></span>
    <h1>Order confirmed.</h1>
    <p className="success-copy">Your demo checkout is complete. {purchase.seller.name} has your order and can coordinate handover with you.</p>
    <div className="success-order"><div><span>Order reference</span><strong>{purchase.id}</strong></div><div><span>Amount</span><strong>{formatPrice(purchase.amount)}</strong></div><div><span>Payment</span><strong>Approved · demo</strong></div></div>
    <div className="row"><Link className="btn btn-primary" to="/account?tab=purchases">View my order</Link><Link className="btn" to={`/vehicles/${onVehicle}`}>Back to the car</Link></div>
    <p className="fine-print">This competition demo simulates payment. No real charge was made and no payment details were saved.</p>
  </section>
}

function PaymentForm({ vehicle, offerId }: { vehicle: VehicleDetail; offerId: string }) {
  const offer = vehicle.offers.find((item) => item.id === offerId && item.mode === 'buy')
  const [form, setForm] = useState<CardForm>({ name: '', number: '', expiry: '', cvc: '' })
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [purchase, setPurchase] = useState<Purchase>()
  useTitle(`Checkout · ${vehicleName(vehicle)}`)

  if (!offer) return <Message title="This purchase option is unavailable" action={<Link className="btn" to={`/vehicles/${vehicle.id}`}>Return to the car</Link>}>Choose an available dealership listing before checking out.</Message>
  if (purchase) return <PurchaseComplete purchase={purchase} onVehicle={vehicle.id} />

  const numberDigits = form.number.replace(/\D/g, '')
  const update = (key: keyof CardForm) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(undefined)
    if (!form.name.trim() || numberDigits.length !== 16 || !/^\d{2}\/\d{2}$/.test(form.expiry) || !/^\d{3,4}$/.test(form.cvc)) {
      setError('Enter the demo card details shown below to continue.')
      return
    }
    setBusy(true)
    try {
      // Card fields stay in this component. Only the selected listing is sent to the demo order API.
      const order = await api.createDemoPurchase(offer.id)
      setForm({ name: '', number: '', expiry: '', cvc: '' })
      setPurchase(order)
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="checkout-layout">
    <section className="checkout-main">
      <Link className="checkout-back" to={`/vehicles/${vehicle.id}`}><ArrowLeft /> Back to vehicle</Link>
      <header className="checkout-heading"><h1>Make it yours.</h1><p>Demo checkout · review your selection and finish your order in one place.</p></header>
      <Progress />
      <form className="checkout-form" onSubmit={submit}>
        <fieldset className="checkout-fieldset">
          <legend><span>01</span> Payment details</legend>
          <div className="demo-card-note"><LockKeyhole /><div><strong>Demo card</strong><p>Use the sample details below. This checkout does not save or send card credentials.</p></div></div>
          <div className="demo-card-values"><span>Card number <strong>4242 4242 4242 4242</strong></span><span>Expiry <strong>12/30</strong></span><span>Security code <strong>123</strong></span></div>
          <Field label="Name on card"><input required autoComplete="off" name="cardholder" placeholder="Demo Customer" value={form.name} onChange={update('name')} /></Field>
          <Field label="Card number"><input required autoComplete="off" inputMode="numeric" name="card-number" placeholder="4242 4242 4242 4242" value={form.number} onChange={update('number')} /></Field>
          <div className="field-row"><Field label="Expiry date"><input required autoComplete="off" inputMode="numeric" name="card-expiry" placeholder="MM/YY" value={form.expiry} onChange={update('expiry')} /></Field><Field label="Security code"><input required autoComplete="off" inputMode="numeric" name="card-cvc" placeholder="123" value={form.cvc} onChange={update('cvc')} /></Field></div>
          <p className="checkout-privacy"><ShieldCheck /> Payment fields remain in this page and are discarded after checkout.</p>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
        </fieldset>
        <button className="btn btn-primary btn-wide checkout-submit" disabled={busy}>{busy ? 'Confirming order…' : <>Place order <span>{formatPrice(offer.price)}</span><ArrowRight /></>}</button>
      </form>
    </section>
    <aside className="checkout-summary">
      <div className="checkout-summary-head"><span>Order summary</span><span className="checkout-lock"><LockKeyhole /></span></div>
      <div className="checkout-car"><Picture src={offer.images[0] || vehicle.images[0]} alt={`${vehicleName(vehicle)} listing`} fallback="Vehicle image" /></div>
      <div className="checkout-car-title"><div><h2>{vehicleName(vehicle)}</h2><p>{vehicle.year} · {conditionLabel[offer.condition]}{offer.condition === 'used' ? ` · ${formatKm(offer.mileageKm)}` : ''}</p></div><strong>{formatPrice(offer.price)}</strong></div>
      <div className="checkout-seller"><Picture src={offer.seller.logoUrl} alt="" fallback={offer.seller.name[0]} /><div><span>Sold by</span><strong>{offer.seller.name}</strong><small>{offer.seller.area}</small></div></div>
      <dl className="checkout-total"><div><dt>Vehicle</dt><dd>{formatPrice(offer.price)}</dd></div><div><dt>Fees</dt><dd>None</dd></div><div className="checkout-grand-total"><dt>Total due</dt><dd>{formatPrice(offer.price)}</dd></div></dl>
      <p className="checkout-demo-warning">Demo payment only. No real charge or card storage.</p>
    </aside>
  </div>
}

function CheckoutLoader({ vehicleId, offerId }: { vehicleId: string; offerId: string }) {
  const state = useAsync(() => api.vehicle(vehicleId), [vehicleId])
  return <Async state={state}>{(vehicle) => <PaymentForm vehicle={vehicle} offerId={offerId} />}</Async>
}

export function CheckoutPage() {
  const { vehicleId = '', offerId = '' } = useParams()
  return <div className="checkout-page"><CheckoutLoader vehicleId={vehicleId} offerId={offerId} /></div>
}
