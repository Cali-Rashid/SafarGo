import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, type User } from '../api'
import { AuthDialog } from '../components/AuthDialog'

interface Session {
  user: User | null
  /** False until the first session check has finished. */
  ready: boolean
  setUser: (user: User | null) => void
  signOut: () => Promise<void>
  /** Runs `action` now if signed in, otherwise after a successful sign-in. */
  withSignIn: (action?: (user: User) => void, reason?: string) => void
  favorites: Set<string>
  toggleFavorite: (vehicleId: string) => void
  unread: number
  refreshUnread: () => void
}

const Context = createContext<Session | null>(null)

export function useSession() {
  const value = useContext(Context)
  if (!value) throw new Error('useSession needs a SessionProvider')
  return value
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [prompt, setPrompt] = useState<{ action?: (user: User) => void; reason?: string } | null>(null)
  const [favorites, setFavorites] = useState(new Set<string>())
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    api.me().then(setUser, () => setUser(null)).finally(() => setReady(true))
  }, [])

  const refreshUnread = useCallback(() => {
    api.notifications().then((list) => setUnread(list.filter((n) => !n.read).length), () => setUnread(0))
  }, [])

  const userId = user?.id
  const isCustomer = user?.role === 'customer'
  useEffect(() => {
    setFavorites(new Set())
    setUnread(0)
    if (!userId) return
    refreshUnread()
    if (isCustomer) api.favorites().then((list) => setFavorites(new Set(list.map((v) => v.id))), () => undefined)
  }, [userId, isCustomer, refreshUnread])

  const withSignIn = useCallback<Session['withSignIn']>((action, reason) => {
    if (user) action?.(user)
    else setPrompt({ action, reason })
  }, [user])

  const toggleFavorite = useCallback((vehicleId: string) => {
    withSignIn((signedIn) => {
      if (signedIn.role !== 'customer') return
      const saved = !favorites.has(vehicleId)
      const apply = (on: boolean) => setFavorites((prev) => {
        const next = new Set(prev)
        if (on) next.add(vehicleId)
        else next.delete(vehicleId)
        return next
      })
      apply(saved)
      api.setFavorite(vehicleId, saved).catch(() => apply(!saved))
    }, 'Sign in to save vehicles to your favorites.')
  }, [favorites, withSignIn])

  const value = useMemo<Session>(() => ({
    user, ready, setUser, withSignIn, favorites, toggleFavorite, unread, refreshUnread,
    signOut: async () => { await api.signOut(); setUser(null) },
  }), [user, ready, withSignIn, favorites, toggleFavorite, unread, refreshUnread])

  return (
    <Context.Provider value={value}>
      {children}
      {prompt && (
        <AuthDialog
          reason={prompt.reason}
          onClose={() => setPrompt(null)}
          onSignedIn={(signedIn) => {
            setUser(signedIn)
            setPrompt(null)
            prompt.action?.(signedIn)
          }}
        />
      )}
    </Context.Provider>
  )
}
