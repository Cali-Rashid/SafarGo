import { CarFront, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, sampleAccounts, usingSampleData, type SignUpRole, type User } from '../api'
import { roleLabel } from '../lib/format'
import { WhatsappField } from './editors'
import { Dialog, Field, Form, Segmented } from './ui'

const modes = [{ id: 'in', label: 'Sign in' }, { id: 'up', label: 'Create account' }] as const

const accountTypes: { role: SignUpRole; text: string }[] = [
  { role: 'customer', text: 'Buy or rent cars' },
  { role: 'dealership', text: 'Sell cars' },
  { role: 'agency', text: 'Rent out cars' },
  { role: 'brand', text: 'Manage a car brand' },
]

export function AuthDialog({ reason, onClose, onSignedIn }: {
  reason?: string; onClose: () => void; onSignedIn: (user: User) => void
}) {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [error, setError] = useState<string>()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [role, setRole] = useState<SignUpRole>('customer')
  const [business, setBusiness] = useState({ name: '', address: '', area: '', whatsapp: '' })
  const navigate = useNavigate()
  const bind = (key: keyof typeof form) => ({
    value: form[key], required: true,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  })

  const bindBusiness = (key: 'name' | 'address' | 'area') => ({
    value: business[key], required: true,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setBusiness({ ...business, [key]: e.target.value }),
  })
  const register = async () => {
    if (role === 'customer') return onSignedIn(await api.register({ ...form, role }))
    const details = role === 'brand' ? { name: business.name.trim(), about: '' } : { ...business, name: business.name.trim(), about: '', phone: form.phone }
    onSignedIn(await api.register({ ...form, role, business: details }))
    navigate('/dashboard')
  }

  return (
    <Dialog title={mode === 'in' ? 'Welcome back' : 'Join SafarGo'} onClose={onClose} className="auth-dialog">
      <aside className="auth-welcome" aria-label="About SafarGo">
        <span className="auth-symbol"><CarFront aria-hidden="true" /></span>
        <div><strong>SafarGo</strong><p>Find the car. Meet the seller.</p></div>
        <p className="auth-promise"><ShieldCheck aria-hidden="true" /> Your account keeps your enquiries and saved cars together.</p>
      </aside>
      <div className="auth-content" key={mode}>
        {reason && <p className="lead auth-reason">{reason}</p>}
        <Segmented label="Sign in or create an account" options={modes} value={mode} onChange={setMode} />
        <Form
          key={mode} className="auth-form" submitLabel={mode === 'in' ? 'Sign in' : 'Create account'}
          onSubmit={mode === 'in' ? async () => onSignedIn(await api.signIn(form.email, form.password)) : register}
        >
          {mode === 'up' && (
            <fieldset className="offer-options account-types">
              <legend>Account type</legend>
              {accountTypes.map((t) => (
                <label key={t.role}>
                  <input type="radio" name="account-type" checked={role === t.role} onChange={() => setRole(t.role)} />
                  <span><strong>{roleLabel[t.role]}</strong><small>{t.text}</small></span>
                </label>
              ))}
            </fieldset>
          )}
          {mode === 'up' && role !== 'customer' && (
            <>
              <Field label={role === 'brand' ? 'Brand name' : 'Business name'}><input autoComplete="organization" {...bindBusiness('name')} /></Field>
              {role !== 'brand' && (
                <>
                  <div className="field-row">
                    <Field label="Address"><input autoComplete="street-address" {...bindBusiness('address')} /></Field>
                    <Field label="City or area"><input {...bindBusiness('area')} /></Field>
                  </div>
                  <WhatsappField value={business.whatsapp} onChange={(whatsapp) => setBusiness({ ...business, whatsapp })} />
                </>
              )}
            </>
          )}
          {mode === 'up' && <Field label={role === 'customer' ? 'Name' : 'Your name'}><input autoComplete="name" {...bind('name')} /></Field>}
          <Field label="Email"><input type="email" autoComplete="email" {...bind('email')} /></Field>
          {mode === 'up' && <Field label="Phone"><input type="tel" autoComplete="tel" {...bind('phone')} /></Field>}
          <Field label="Password">
            <input type="password" minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} {...bind('password')} />
          </Field>
          {mode === 'up' && role !== 'customer' && <p className="fine-print">An admin checks every business before customers can see it.</p>}
        </Form>
        {usingSampleData && (
          <section className="sample-accounts">
            <h3>Explore the sample</h3>
            <p>Sample sign-in uses no real passwords. Choose an account to preview its workspace.</p>
            <div className="sample-account-actions">
              {sampleAccounts.map((a) => (
                <button key={a.email} type="button" className="btn btn-small" onClick={() => api.signIn(a.email, '').then(onSignedIn, (e: Error) => setError(e.message))}>
                  {roleLabel[a.role]}
                </button>
              ))}
            </div>
            {error && <p className="notice notice-error" role="alert">{error}</p>}
          </section>
        )}
      </div>
    </Dialog>
  )
}
