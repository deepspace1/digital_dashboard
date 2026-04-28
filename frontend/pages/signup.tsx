import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { ensureProfile } from '../lib/profileService'
import { getAvailableCharities, registerLocalUser, syncSupabaseUser } from '../lib/localPlatform'
import { getSupabaseClient } from '../lib/supabaseClient'
import { usePlatform } from '../lib/usePlatform'

export default function Signup() {
  const router = useRouter()
  const { refresh, session } = usePlatform()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('monthly')
  const [charities, setCharities] = useState<any[]>([])
  const [charityId, setCharityId] = useState('')
  const [charityPercentage, setCharityPercentage] = useState(10)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadCharities()
  }, [])

  useEffect(() => {
    if (session) {
      router.replace('/dashboard')
    }
  }, [router, session])

  function loadCharities() {
    const nextCharities = getAvailableCharities()
    setCharities(nextCharities)
    if (nextCharities[0]?.id) {
      setCharityId(nextCharities[0].id)
    }
  }

  async function handleSubmit(e: any) {
    e.preventDefault()
    setMessage('')
    if (!fullName.trim() || !email || !password) return setMessage('Full name, email, and password are required.')

    setSubmitting(true)
    const donationFraction = Math.max(10, charityPercentage) / 100

    try {
      const supabase = getSupabaseClient()
      let note = 'Account created. Your workspace is ready.'

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              charity_id: charityId || null,
              charity_percentage: donationFraction,
              plan,
            },
          },
        })

        if (error) {
          registerLocalUser({
            fullName,
            email,
            password,
            charityId,
            charityPercentage,
            plan,
          })
          note = `Local account created. Supabase signup still needs attention: ${error.message}`
        } else if (data?.user) {
          syncSupabaseUser({
            id: data.user.id,
            email: data.user.email ?? email,
            fullName,
            role: 'subscriber',
            charityId,
            charityPercentage,
            plan,
          })

          note = data.session
            ? 'Account created and signed in.'
            : 'Account created. Check your email if Supabase confirmation is enabled.'

          try {
            await ensureProfile({
              user: data.user,
              charityId: charityId || undefined,
              charityPercentage: donationFraction,
            })
          } catch (profileError: any) {
            note = `${note} Profile sync will finish once the latest Supabase migrations are applied.`
            if (profileError?.message) {
              console.warn(profileError.message)
            }
          }
        }
      } else {
        registerLocalUser({
          fullName,
          email,
          password,
          charityId,
          charityPercentage,
          plan,
        })
      }

      refresh()
      setMessage(note)
      router.push('/dashboard')
    } catch (error: any) {
      setMessage(error.message || String(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f1e8] px-4 py-10">
      <div className="w-full max-w-lg border border-black/10 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-black mb-4">Create your account</h1>
        <p className="mb-6 text-sm leading-6 text-[#6b6253]">
          Start with a working local account right away. If Supabase keys are connected, we will sync signup there too.
        </p>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-bold">Full name</label>
            <input className="w-full border p-2 rounded" value={fullName} onChange={e => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-bold">Email</label>
            <input className="w-full border p-2 rounded" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-bold">Password</label>
            <input className="w-full border p-2 rounded" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-bold">Subscription plan</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPlan('monthly')}
                className={plan === 'monthly' ? 'rounded bg-[#1f3d2b] px-4 py-3 text-sm font-black text-white' : 'rounded border border-black/10 px-4 py-3 text-sm font-black'}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setPlan('yearly')}
                className={plan === 'yearly' ? 'rounded bg-[#181713] px-4 py-3 text-sm font-black text-white' : 'rounded border border-black/10 px-4 py-3 text-sm font-black'}
              >
                Yearly
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold">Choose charity</label>
            <select
              className="w-full border p-2 rounded"
              value={charityId}
              onChange={e => setCharityId(e.target.value)}
              disabled={charities.length === 0}
            >
              {charities.length === 0 && <option value="">No charities available yet</option>}
              {charities.map(charity => (
                <option key={charity.id} value={charity.id}>
                  {charity.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold">Charity percentage</label>
            <input
              className="w-full border p-2 rounded"
              type="number"
              min={10}
              max={100}
              value={charityPercentage}
              onChange={e => setCharityPercentage(Number(e.target.value))}
              required
            />
          </div>
          {message && <p className="text-sm text-red-600">{message}</p>}
          <div className="flex items-center justify-between gap-3">
            <button className="px-4 py-2 bg-[#1f3d2b] text-white rounded font-black" type="submit" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
            <Link href="/login" className="text-sm font-semibold">Already have an account?</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
