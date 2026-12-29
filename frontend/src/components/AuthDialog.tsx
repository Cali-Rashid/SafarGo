import { useState } from 'react'
import { api, sampleAccounts, usingSampleData, type User } from '../api'
import { roleLabel } from '../lib/format'
import { Dialog, Field, Form, Segmented } from './ui'

const modes = [{ id: 'in', label: 'Sign in' }, { id: 'up', label: 'Create account' }] as const

export function AuthDialog({ reason, onClose, onSignedIn }: {
  reason?: string; onClose: () => void; onSignedIn: (user: User) => void
}) {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [error, setError] = useState<string>()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const bind = (key: keyof typeof form) => ({
    value: form[key], required: true,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  })

  return (
    <Dialog title={mode === 'in' ? 'Sign in' : 'Create account'} onClose={onClose}>
      {reason && <p className="lead">{reason}</p>}
      <Segmented label="Sign in or create an account" options={modes} value={mode} onChange={setMode} />
      <Form
        key={mode} submitLabel={mode === 'in' ? 'Sign in' : 'Create account'}
        onSubmit={async () => onSignedIn(mode === 'in' ? await api.signIn(form.email, form.password) : await api.register(form))}
      >
        {mode === 'up' && <Field label="Name"><input autoComplete="name" {...bind('name')} /></Field>}
        <Field label="Email"><input type="email" autoComplete="email" {...bind('email')} /></Field>
        {mode === 'up' && <Field label="Phone"><input type="tel" autoComplete="tel" {...bind('phone')} /></Field>}
        <Field label="Password">
          <input type="password" minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} {...bind('password')} />
        </Field>
      </Form>
      {usingSampleData && (
        <section className="sample-accounts">
          <h3>Sample accounts</h3>
          <p>There is no backend yet, so passwords are neither checked nor stored. Do not type a real one. Pick a role to look around:</p>
          <div className="row">
            {sampleAccounts.map((a) => (
              <button key={a.email} type="button" className="btn btn-small" onClick={() => api.signIn(a.email, '').then(onSignedIn, (e: Error) => setError(e.message))}>
                {roleLabel[a.role]}
              </button>
            ))}
          </div>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
        </section>
      )}
    </Dialog>
  )
}
