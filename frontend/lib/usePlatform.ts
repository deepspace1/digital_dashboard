import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { AppState } from './demoPlatform'
import { hasSupabaseConfig } from './env'
import {
  clearLocalSession,
  getLocalSession,
  getPlatformStateForUser,
  resetLocalPlatformData,
  savePlatformStateForUser,
  type LocalSession,
} from './localPlatform'
import { getSupabaseClient } from './supabaseClient'

type PlatformContextValue = {
  ready: boolean
  mode: 'local' | 'supabase-assisted'
  session: LocalSession | null
  state: AppState | null
  refresh: () => void
  update: (updater: (state: AppState) => AppState) => void
  reset: () => void
  signOut: () => Promise<void>
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<LocalSession | null>(null)
  const [state, setState] = useState<AppState | null>(null)

  function refresh() {
    const nextSession = getLocalSession()
    setSession(nextSession)
    setState(nextSession ? getPlatformStateForUser(nextSession.userId) : null)
    setReady(true)
  }

  useEffect(() => {
    refresh()

    function handleStorage() {
      refresh()
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  function update(updater: (value: AppState) => AppState) {
    setState(current => {
      const activeSession = session ?? getLocalSession()
      const base = current ?? (activeSession ? getPlatformStateForUser(activeSession.userId) : null)

      if (!activeSession || !base) return current

      const next = updater(base)
      savePlatformStateForUser(activeSession.userId, base, next)
      return getPlatformStateForUser(activeSession.userId)
    })
  }

  function reset() {
    resetLocalPlatformData()
    refresh()
  }

  async function signOut() {
    const supabase = getSupabaseClient()
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined)
    }

    clearLocalSession()
    refresh()
  }

  return createElement(
    PlatformContext.Provider,
    {
      value: {
        ready,
        mode: hasSupabaseConfig() ? 'supabase-assisted' : 'local',
        session,
        state,
        refresh,
        update,
        reset,
        signOut,
      },
    },
    children,
  )
}

export function usePlatform() {
  const context = useContext(PlatformContext)
  if (!context) {
    throw new Error('usePlatform must be used within PlatformProvider.')
  }

  return context
}
