import Link from 'next/link'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { CalendarDays, CircleDollarSign, HeartHandshake, Trophy, Upload } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import {
  cancelSubscription,
  createSubscription,
  formatCurrency,
  getSelectedCharity,
  getCharityContributionTotals,
  getTotalPrizePoolAmount,
  renewSubscription,
  resetPassword,
  runDrawSimulation,
  updateUserProfile,
  uploadWinnerProof,
} from '../lib/prdFunctions'
import { usePlatform } from '../lib/usePlatform'

export default function Dashboard() {
  const { session, state, update } = usePlatform()
  const [fullName, setFullName] = useState('')
  const [notice, setNotice] = useState('')

  if (!state) return null

  const charity = getSelectedCharity(state)
  const latestDraw = state.draws[0]
  const latestWin = state.winnings[0]

  return (
    <AppShell>
      <section className="bg-[#1f3d2b] px-4 py-10 text-white sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#f7c948]">Subscriber dashboard</p>
            <h1 className="mt-3 text-4xl font-black sm:text-6xl">Welcome back, {state.profile.fullName}</h1>
            <p className="mt-4 max-w-2xl text-white/80">
              Your account is active, your latest scores are draw-ready, and {charity.name} receives {state.charityPercentage}% from your subscription.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Metric label="Prize pool" value={formatCurrency(getTotalPrizePoolAmount(state))} icon={<CircleDollarSign size={18} />} />
            <Metric label="Charity impact" value={formatCurrency(getCharityContributionTotals(state))} icon={<HeartHandshake size={18} />} />
            <Metric label="Scores stored" value={`${state.scores.length}/5`} icon={<Trophy size={18} />} />
            <Metric label="Renewal" value={state.subscription.renewalDate} icon={<CalendarDays size={18} />} />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-8 sm:px-6 lg:grid-cols-3">
        <div className="bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black">Monthly draw</h2>
              <p className="text-sm text-[#6b6253]">Next draw: {latestDraw.drawDate}</p>
            </div>
            <button
              type="button"
              onClick={() => update(runDrawSimulation)}
              className="bg-[#d95f3d] px-4 py-3 text-sm font-black text-white"
            >
              Run simulation
            </button>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {latestDraw.numbers.map(number => (
              <span key={number} className="grid h-14 w-14 place-items-center bg-[#181713] text-xl font-black text-white">
                {number}
              </span>
            ))}
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Payout label="5 Match" value="40%" rollover="Rolls over" />
            <Payout label="4 Match" value="35%" rollover="Split equally" />
            <Payout label="3 Match" value="25%" rollover="Split equally" />
          </div>
        </div>

        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Winner verification</h2>
          {latestWin ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#6b6253]">{latestWin.matchType}-match win waiting for proof.</p>
              <p className="text-4xl font-black">{formatCurrency(latestWin.amount)}</p>
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/30 p-4 text-sm font-bold">
                <Upload size={18} />
                Upload proof
                <input
                  type="file"
                  className="hidden"
                  onChange={event => {
                    const fileName = event.target.files?.[0]?.name
                    if (!fileName) return
                    update(current => uploadWinnerProof(current, latestWin.id, fileName))
                  }}
                />
              </label>
              {latestWin.proofName && <p className="bg-[#f7c948]/30 p-3 text-sm font-bold">Proof uploaded: {latestWin.proofName}</p>}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6b6253]">No winnings yet.</p>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 pb-8 sm:px-6 lg:grid-cols-3">
        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Subscription</h2>
          <p className="mt-2 text-sm text-[#6b6253]">Current plan: {state.subscription.plan}, status: {state.subscription.status}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => update(current => createSubscription(current, 'monthly').state)} className="bg-[#1f3d2b] px-3 py-3 text-sm font-black text-white">Monthly</button>
            <button type="button" onClick={() => update(current => createSubscription(current, 'yearly').state)} className="bg-[#181713] px-3 py-3 text-sm font-black text-white">Yearly</button>
            <button type="button" onClick={() => update(cancelSubscription)} className="border border-black/10 px-3 py-3 text-sm font-black">Cancel</button>
            <button type="button" onClick={() => update(renewSubscription)} className="border border-black/10 px-3 py-3 text-sm font-black">Renew</button>
          </div>
        </div>

        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Profile</h2>
          <p className="mt-2 text-sm text-[#6b6253]">{state.profile.email}</p>
          <form
            className="mt-4 flex gap-2"
            onSubmit={event => {
              event.preventDefault()
              if (!fullName.trim()) return
              update(current => updateUserProfile(current, { fullName }))
              setNotice('Profile updated.')
              setFullName('')
            }}
          >
            <input value={fullName} onChange={event => setFullName(event.target.value)} placeholder={state.profile.fullName} className="min-w-0 flex-1 border border-black/10 px-3 py-3 outline-none" />
            <button className="bg-[#1f3d2b] px-3 py-3 text-sm font-black text-white">Save</button>
          </form>
        </div>

        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Notifications</h2>
          <p className="mt-2 text-sm text-[#6b6253]">{notice || 'No new messages.'}</p>
          <button
            type="button"
            onClick={() => setNotice(resetPassword(state.profile.email).message)}
            className="mt-4 w-full bg-[#f7c948] px-3 py-3 text-sm font-black text-[#181713]"
          >
            Send reset email
          </button>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 pb-8 sm:px-6 lg:grid-cols-2">
        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Recent activity</h2>
          <div className="mt-4 space-y-3">
            {state.scores.slice(0, 3).map(score => (
              <div key={score.id} className="flex items-center justify-between border border-black/10 p-3">
                <span className="text-sm text-[#6b6253]">{score.score_date}</span>
                <span className="text-lg font-black">{score.score_value} pts</span>
              </div>
            ))}
            {state.scores.length === 0 && <p className="text-sm text-[#6b6253]">Add your first score to become draw-ready.</p>}
          </div>
        </div>

        <div className="bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black">Account summary</h2>
          <div className="mt-4 space-y-3 text-sm text-[#6b6253]">
            <p><span className="font-black text-[#181713]">Signed in as:</span> {state.profile.email}</p>
            <p><span className="font-black text-[#181713]">Role:</span> {session?.role}</p>
            <p><span className="font-black text-[#181713]">Selected charity:</span> {charity.name}</p>
            <p><span className="font-black text-[#181713]">Current contribution:</span> {state.charityPercentage}% of subscription value</p>
          </div>
        </div>
      </section>

      <section className={`mx-auto grid max-w-7xl gap-5 px-4 pb-10 sm:px-6 ${session?.role === 'admin' ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <Action href="/scores" title="Manage scores" text="Add, edit, and delete latest Stableford scores." />
        <Action href="/charities" title="Choose charity" text="Search charities and adjust your donation percentage." />
        {session?.role === 'admin' && <Action href="/admin" title="Admin control" text="Manage users, draws, winners, charities, and reports." />}
      </section>
    </AppShell>
  )
}

function Metric({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <div className="bg-white/10 p-4 backdrop-blur">
      <div className="mb-3 text-[#f7c948]">{icon}</div>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">{label}</p>
      <p className="mt-2 text-2xl font-black">{value}</p>
    </div>
  )
}

function Payout({ label, value, rollover }: { label: string; value: string; rollover: string }) {
  return (
    <div className="border border-black/10 p-4">
      <p className="text-sm font-bold text-[#6b6253]">{label}</p>
      <p className="text-3xl font-black">{value}</p>
      <p className="text-xs uppercase tracking-[0.16em] text-[#9a563f]">{rollover}</p>
    </div>
  )
}

function Action({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} className="block bg-white p-5 shadow-sm transition hover:-translate-y-1">
      <h3 className="text-xl font-black">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#6b6253]">{text}</p>
    </Link>
  )
}
