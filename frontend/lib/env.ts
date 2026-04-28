const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

export function hasSupabaseConfig() {
  return Boolean(supabaseUrl && supabaseKey)
}

export function getOptionalSupabaseConfig() {
  if (!hasSupabaseConfig()) return null
  return {
    supabaseUrl,
    supabaseKey,
  }
}

export function getSupabaseConfig() {
  const config = getOptionalSupabaseConfig()
  if (!config) {
    throw new Error(
      'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and either NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    )
  }

  return config
}
