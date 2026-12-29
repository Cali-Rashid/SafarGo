import { useState } from 'react'
import { api, type BodyType, type BusinessInput, type OfferInput, type VehicleInput } from '../api'
import { bodyLabel } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { Async, Field, Form, ImageField } from './ui'

type Change = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>

/** Shared by brand accounts (submits for approval) and admins (saves directly). */
export function VehicleForm({ initial, brandId, submitLabel, onSave }: {
  initial?: VehicleInput; brandId?: string; submitLabel: string; onSave: (input: VehicleInput) => Promise<unknown>
}) {
  const options = useAsync(() => api.filterOptions(), [])
  const [form, setForm] = useState<VehicleInput>(() => {
    if (!initial) return { brandId: brandId ?? '', model: '', year: new Date().getFullYear(), body: 'sedan', transmission: '', fuel: '', engine: '', horsepower: 100, background: '', images: [] }
    // Keep only the editable fields of the record that was passed in.
    const { brandId: brand, model, year, body, transmission, fuel, engine, horsepower, background, images } = initial
    return { brandId: brand, model, year, body, transmission, fuel, engine, horsepower, background, images }
  })
  const bind = (key: 'brandId' | 'model' | 'transmission' | 'fuel' | 'engine' | 'background') => ({
    required: true, value: form[key], onChange: (e: Change) => setForm({ ...form, [key]: e.target.value }),
  })
  const number = (key: 'year' | 'horsepower') => ({
    required: true, type: 'number', value: form[key] || '', onChange: (e: Change) => setForm({ ...form, [key]: Number(e.target.value) }),
  })
  return (
    <Form submitLabel={submitLabel} onSubmit={() => onSave(form)}>
      {!brandId && (
        <Field label="Brand" error={options.error && 'Brands could not be loaded. Close this and try again.'}><select {...bind('brandId')}><option value="">Choose a brand</option>{options.data?.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      )}
      <div className="field-row">
        <Field label="Model"><input {...bind('model')} /></Field>
        <Field label="Year"><input min={1900} max={2100} {...number('year')} /></Field>
        <Field label="Vehicle type">
          <select value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value as BodyType })}>
            {(Object.keys(bodyLabel) as BodyType[]).map((b) => <option key={b} value={b}>{bodyLabel[b]}</option>)}
          </select>
        </Field>
        <Field label="Horsepower"><input min={1} {...number('horsepower')} /></Field>
        <Field label="Transmission"><input {...bind('transmission')} /></Field>
        <Field label="Fuel"><input {...bind('fuel')} /></Field>
      </div>
      <Field label="Engine"><input {...bind('engine')} /></Field>
      <Field label="Background" hint="A short history of the model."><textarea rows={3} {...bind('background')} /></Field>
      <ImageField label="Photos" multiple value={form.images} onChange={(images) => setForm({ ...form, images })} />
    </Form>
  )
}

export function OfferForm({ initial, mode, onSave }: {
  initial?: OfferInput; mode: OfferInput['mode']; onSave: (input: OfferInput) => Promise<unknown>
}) {
  const catalogue = useAsync(() => api.searchVehicles('', {}), [])
  const [form, setForm] = useState<OfferInput>(() => {
    if (!initial) return { vehicleId: '', mode, condition: 'used', price: 0, mileageKm: 0, quantity: 1, available: true }
    const { vehicleId, condition, price, mileageKm, quantity, available } = initial
    return { vehicleId, mode, condition, price, mileageKm, quantity, available }
  })
  const number = (key: 'price' | 'mileageKm' | 'quantity', min: number) => ({
    required: true, type: 'number', min, value: form[key] === 0 && key === 'price' ? '' : form[key],
    onChange: (e: Change) => setForm({ ...form, [key]: Number(e.target.value) }),
  })
  return (
    <Async state={catalogue}>
      {(vehicles) => (
        <Form submitLabel="Submit for approval" onSubmit={() => onSave(form.condition === 'new' ? { ...form, mileageKm: 0 } : form)}>
          <Field label="Vehicle">
            <select required disabled={!!initial} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              <option value="">Choose a vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.brand.name} {v.model} {v.year}</option>)}
            </select>
          </Field>
          <div className="field-row">
            <Field label="Condition">
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as OfferInput['condition'] })}><option value="new">New</option><option value="used">Used</option></select>
            </Field>
            <Field label={mode === 'rent' ? 'Price per day' : 'Price'}><input {...number('price', 1)} /></Field>
            <Field label="Quantity"><input {...number('quantity', 0)} /></Field>
            {form.condition === 'used' && <Field label="Mileage (km)"><input {...number('mileageKm', 0)} /></Field>}
          </div>
          <label className="check"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} /> Available now</label>
        </Form>
      )}
    </Async>
  )
}

export function BusinessForm({ initial, isBrand, submitLabel, onSave }: {
  initial: BusinessInput; isBrand: boolean; submitLabel: string; onSave: (input: BusinessInput) => Promise<unknown>
}) {
  const [form, setForm] = useState<BusinessInput>(() => {
    const { name, logoUrl, about, address, phone, whatsapp } = initial
    return isBrand ? { name, logoUrl, about } : { name, logoUrl, about, address, phone, whatsapp }
  })
  const bind = (key: 'name' | 'about' | 'address' | 'phone' | 'whatsapp') => ({
    required: true, value: form[key] ?? '', onChange: (e: Change) => setForm({ ...form, [key]: e.target.value }),
  })
  return (
    <Form submitLabel={submitLabel} success="Sent for approval." onSubmit={() => onSave(form)}>
      <ImageField label="Logo" value={form.logoUrl ? [form.logoUrl] : []} onChange={([img]) => setForm({ ...form, logoUrl: img })} />
      <Field label={isBrand ? 'Brand name' : 'Business name'}><input {...bind('name')} /></Field>
      <Field label={isBrand ? 'Brand history' : 'About'}><textarea rows={3} {...bind('about')} /></Field>
      {!isBrand && (
        <>
          <Field label="Address"><input {...bind('address')} /></Field>
          <div className="field-row">
            <Field label="Phone"><input type="tel" {...bind('phone')} /></Field>
            <Field label="WhatsApp number" hint="Include the country code. Customers reach you here.">
              <input type="tel" pattern="\+[0-9][0-9 ]{7,18}" title="Start with + and the country code" {...bind('whatsapp')} />
            </Field>
          </div>
        </>
      )}
    </Form>
  )
}
