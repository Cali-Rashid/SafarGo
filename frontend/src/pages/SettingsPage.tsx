import { useState } from 'react'
import { api } from '../api'
import { Field, Form, ImageField, Picture, useTitle } from '../components/ui'
import { useSession } from '../state/session'

export function SettingsPage() {
  const { user, setUser, signOut } = useSession()
  const { name, phone, address, avatarUrl } = user!
  const [form, setForm] = useState({ name, phone, address, avatarUrl })
  useTitle('Settings')
  const bind = (key: 'name' | 'phone' | 'address') => ({
    value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  })
  return (
    <div className="account-screen settings-screen">
      <header className="account-masthead">
        <Picture src={user!.avatarUrl} alt="" fallback={user!.name[0]} className="avatar account-avatar" />
        <div className="account-identity"><h1>Profile settings</h1><p>{user!.name}, {user!.email}</p></div>
      </header>
      <section className="settings-panel">
        <h2>Personal details</h2>
        <p className="lead">Keep the details sellers use when you contact them up to date.</p>
        <Form submitLabel="Save changes" success="Your profile has been saved." onSubmit={async () => setUser(await api.updateProfile(form))}>
          <ImageField label="Profile image" value={form.avatarUrl ? [form.avatarUrl] : []} onChange={([img]) => setForm({ ...form, avatarUrl: img })} />
          <Field label="Name"><input required autoComplete="name" {...bind('name')} /></Field>
          <Field label="Phone"><input type="tel" autoComplete="tel" {...bind('phone')} /></Field>
          <Field label="Address"><input autoComplete="street-address" {...bind('address')} /></Field>
        </Form>
      </section>
      <section className="settings-account">
        <div><h2>Account access</h2><p>Signed in as {user!.email}</p></div>
        <button className="btn" onClick={async () => { await signOut() }}>Sign out</button>
      </section>
    </div>
  )
}
