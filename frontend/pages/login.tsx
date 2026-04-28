import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react'
import { authenticateLocalUser, seededAccounts, syncSupabaseUser } from '../lib/localPlatform'
import { getSupabaseClient } from '../lib/supabaseClient'
import { usePlatform } from '../lib/usePlatform'

export default function Login() {
  const router = useRouter()
  const { refresh, session } = usePlatform()
  const [email, setEmail] = useState('omg@gmail.com')
  const [password, setPassword] = useState('abcd1234')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (session) {
      router.replace('/dashboard')
    }
  }, [router, session])

  async function handleSubmit(e: any) {
    e.preventDefault()
    setMessage('')
    if (!email || !password) return setMessage('Email and password required')

    setSubmitting(true)
    let supabaseError = ''

    try {
      const supabase = getSupabaseClient()

      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (!error && data?.user) {
          syncSupabaseUser({
            id: data.user.id,
            email: data.user.email ?? email,
            fullName: data.user.user_metadata?.full_name,
            role: data.user.user_metadata?.role === 'admin' ? 'admin' : 'subscriber',
          })
          refresh()
          router.push('/dashboard')
          return
        }

        supabaseError = error?.message ?? ''
      }

      authenticateLocalUser(email, password)
      refresh()
      router.push('/dashboard')
    } catch (error: any) {
      const localError = error.message || String(error)
      setMessage(supabaseError ? `${localError} Supabase also responded with: ${supabaseError}` : localError)
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemoAccount(type: 'subscriber' | 'admin') {
    if (type === 'subscriber') {
      setEmail(seededAccounts.subscriber.email)
      setPassword(seededAccounts.subscriber.password)
    } else {
      setEmail(seededAccounts.admin.email)
      setPassword(seededAccounts.admin.password)
    }
  }

  return (
    <div className="grid min-h-screen bg-[#181713] text-white lg:grid-cols-[1.05fr_.95fr]">
      <section
        className="hidden bg-cover bg-center lg:block"
        style={{ backgroundImage: 'linear-gradient(rgba(24,23,19,.1), rgba(24,23,19,.55)), url(https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=1400&q=85)' }}
      />
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Link href="/" className="text-2xl font-black">Digital Horses</Link>
          <h1 className="mt-10 text-5xl font-black leading-none">Login</h1>
          <p className="mt-4 text-white/65">Use a seeded account below or sign in with Supabase if this environment is connected.</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => fillDemoAccount('subscriber')}
              className="border border-white/20 px-4 py-3 text-left"
            >
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Subscriber</p>
              <p className="mt-1 font-black">{seededAccounts.subscriber.email}</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('admin')}
              className="border border-white/20 px-4 py-3 text-left"
            >
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Admin</p>
              <p className="mt-1 font-black">{seededAccounts.admin.email}</p>
            </button>
          </div>
          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <label className="flex items-center gap-3 border border-white/20 bg-white/10 px-4">
              <Mail size={18} />
              <input className="w-full bg-transparent py-4 text-white outline-none" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <label className="flex items-center gap-3 border border-white/20 bg-white/10 px-4">
              <LockKeyhole size={18} />
              <input className="w-full bg-transparent py-4 text-white outline-none" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
            {message && <p className="bg-[#d95f3d]/20 p-3 text-sm font-bold text-[#ffc3b4]">{message}</p>}
            <button className="flex w-full items-center justify-center gap-2 bg-[#f7c948] px-5 py-4 font-black text-[#181713]" type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Enter app'}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="mt-5 space-y-1 text-sm text-white/55">
            <p>Subscriber password: <span className="font-bold text-white">{seededAccounts.subscriber.password}</span></p>
            <p>Admin password: <span className="font-bold text-white">{seededAccounts.admin.password}</span></p>
            <p className="pt-2">
              Need an account? <Link href="/signup" className="font-bold text-white">Create one here</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
