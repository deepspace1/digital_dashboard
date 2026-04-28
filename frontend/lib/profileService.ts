import type { User } from '@supabase/supabase-js'
import { requireSupabaseClient } from './supabaseClient'

type ProfileInput = {
  user: User
  charityId?: string
  charityPercentage?: number
}

export async function ensureProfile({
  user,
  charityId,
  charityPercentage = 0.1,
}: ProfileInput) {
  const supabase = requireSupabaseClient()

  const payload = {
    id: user.id,
    full_name: user.user_metadata?.full_name ?? null,
    charity_id: charityId ?? user.user_metadata?.charity_id ?? null,
    charity_percentage: charityPercentage ?? user.user_metadata?.charity_percentage ?? 0.1,
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}
