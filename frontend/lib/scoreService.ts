import { requireSupabaseClient } from './supabaseClient'
import { ensureProfile } from './profileService'

export async function getUserScores(userId: string) {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('scores')
    .select('*')
    .eq('user_id', userId)
    .order('score_date', { ascending: false })
  if (error) throw error
  return data
}

export async function addScore(userId: string, score_date: string, score_value: number) {
  const supabase = requireSupabaseClient()
  if (score_value < 1 || score_value > 45) throw new Error('Score must be between 1 and 45')

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user?.id === userId) {
    await ensureProfile({ user })
  }

  // Check for existing score on date
  const { data: existing } = await supabase
    .from('scores')
    .select('id')
    .eq('user_id', userId)
    .eq('score_date', score_date)

  if (existing && existing.length > 0) {
    throw new Error('A score for this date already exists. Edit or delete it instead.')
  }

  const { data, error } = await supabase.from('scores').insert([{ user_id: userId, score_date, score_value }])
  if (error) throw error

  // Prune to latest 5 scores
  const { data: allScores } = await supabase
    .from('scores')
    .select('id, score_date')
    .eq('user_id', userId)
    .order('score_date', { ascending: false })

  if (allScores && allScores.length > 5) {
    const idsToRemove = allScores.slice(5).map((r: any) => r.id)
    await supabase.from('scores').delete().in('id', idsToRemove)
  }

  return data
}

export async function updateScore(id: string, score_value: number) {
  const supabase = requireSupabaseClient()
  if (score_value < 1 || score_value > 45) throw new Error('Score must be between 1 and 45')
  const { data, error } = await supabase.from('scores').update({ score_value }).eq('id', id)
  if (error) throw error
  return data
}

export async function deleteScore(id: string) {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('scores').delete().eq('id', id)
  if (error) throw error
  return data
}
