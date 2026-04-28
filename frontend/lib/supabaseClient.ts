import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getOptionalSupabaseConfig } from './env'

let client: SupabaseClient | null = null

export function getSupabaseClient() {
  const config = getOptionalSupabaseConfig()
  if (!config) return null

  if (!client) {
    client = createClient(config.supabaseUrl, config.supabaseKey)
  }

  return client
}

export function requireSupabaseClient() {
  const supabase = getSupabaseClient()
  if (!supabase) {
    throw new Error('Supabase is not configured for this environment.')
  }

  return supabase
}

export const supabase = getSupabaseClient()

export default supabase
