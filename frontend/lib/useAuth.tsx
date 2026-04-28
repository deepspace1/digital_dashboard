import type { User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { getSupabaseClient } from './supabaseClient'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    let mounted = true
    const supabase = getSupabaseClient()

    if (!supabase) {
      setUser(null)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function signUp({ email, password }: { email: string; password: string }) {
    const supabase = getSupabaseClient()
    if (!supabase) throw new Error('Supabase is not configured for this environment.')
    return await supabase.auth.signUp({ email, password })
  }

  async function signIn({ email, password }: { email: string; password: string }) {
    const supabase = getSupabaseClient()
    if (!supabase) throw new Error('Supabase is not configured for this environment.')
    return await supabase.auth.signInWithPassword({ email, password })
  }

  async function signOut() {
    const supabase = getSupabaseClient()
    if (!supabase) return { error: null }
    return await supabase.auth.signOut()
  }

  return { user, signUp, signIn, signOut }
}
