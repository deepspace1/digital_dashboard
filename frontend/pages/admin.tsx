import { useState } from 'react'
import type { ReactNode } from 'react'
import { CheckCircle2, Dice5, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { formatCurrency } from '../lib/demoPlatform'
import {
  createCharity,
  deleteCharity,
  getCharityContributionTotals,
  getTotalPrizePoolAmount,
  markPayoutCompleted,
  publishDrawResults,
  runDrawSimulation,
  updateUser,
} from '../lib/prdFunctions'
import { usePlatform } from '../lib/usePlatform'

const tabs = ['Users', 'Draws', 'Charities', 'Winners', 'Reports'] as const

export async function getServerSideProps() {
  return { props: {} }
}

export default function Admin() {
  const { session, state, update, reset } = usePlatform()
  const [tab, setTab] = useState<typeof tabs[number]>('Users')
  const [charityName, setCharityName] = useState('')

  if (!state) return null

  if (session?.role !== 'admin') {
    return (
      <AppShell>
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="bg-white p-8 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#9a563f]">Restricted area</p>
            <h1 className="mt-3 text-4xl font-black">Admin access required</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[#6b6253]">
              The management console is now protected. Sign in with the seeded admin account to manage users, draws, charities, and payout workflows.
            </p>
          </div>
        </section>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <section className="bg-[#181713] px-4 py-8 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f7c948]">Admin dashboard</p>
            <h1 className="mt-3 text-4xl font-black sm:text-6xl">Control center</h1>
          </div>
          <button type="button" onClick={reset} className="border border-white/30 px-4 py-3 text-sm font-black">
            Reset demo data
          </button>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map(item => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`px-4 py-3 text-sm font-black ${tab === item ? 'bg-[#1f3d2b] text-white' : 'bg-white'}`}
            >
              {item}
            </button>
          ))}
        </div>

        {tab === 'Users' && (
          <Panel title="User management">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#f4f1e8] text-xs uppercase tracking-[0.16em] text-[#6b6253]">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">Plan</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Scores</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {state.users.map(user => (
                    <tr key={user.id} className="border-b border-black/10">
                      <td className="p-3">
                        <p className="font-black">{user.name}</p>
                        <p className="text-[#6b6253]">{user.email}</p>
                      </td>
                      <td className="p-3 capitalize">{user.plan}</td>
                      <td className="p-3">{user.status}</td>
                      <td className="p-3">{user.scores}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => update(current => updateUser(current, user.id, { status: user.status === 'active' ? 'canceled' : 'active' }))}
                          className="border border-black/10 px-3 py-2 font-bold"
                        >
                          Toggle status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {tab === 'Draws' && (
          <Panel title="Draw management">
            <div className="mb-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => update(runDrawSimulation)} className="flex items-center gap-2 bg-[#d95f3d] px-4 py-3 font-black text-white">
                <Dice5 size={18} />
                Run simulation
              </button>
              <button
                type="button"
                onClick={() => update(current => publishDrawResults(current, current.draws[0].id))}
                className="flex items-center gap-2 bg-[#1f3d2b] px-4 py-3 font-black text-white"
              >
                <CheckCircle2 size={18} />
                Publish latest
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {state.draws.map(draw => (
                <div key={draw.id} className="border border-black/10 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-black">{draw.drawDate}</p>
                    <span className={draw.published ? 'bg-[#1f3d2b] px-2 py-1 text-xs font-bold text-white' : 'bg-[#f7c948] px-2 py-1 text-xs font-bold'}>
                      {draw.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    {draw.numbers.map(number => <span key={number} className="grid h-10 w-10 place-items-center bg-[#181713] font-black text-white">{number}</span>)}
                  </div>
                  <p className="mt-3 text-sm text-[#6b6253]">{draw.entries} entries, {formatCurrency(draw.jackpot)} jackpot</p>
                </div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'Charities' && (
          <Panel title="Charity management">
            <form
              onSubmit={event => {
                event.preventDefault()
                if (!charityName.trim()) return
                update(current => createCharity(current, {
                  name: charityName,
                  cause: 'New listing',
                  description: 'Admin-created charity ready for profile details and media.',
                  imageUrl: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=80',
                  featured: false,
                  events: [],
                }))
                setCharityName('')
              }}
              className="mb-5 flex flex-col gap-3 sm:flex-row"
            >
              <input value={charityName} onChange={event => setCharityName(event.target.value)} placeholder="New charity name" className="flex-1 border border-black/10 px-4 py-3 outline-none" />
              <button className="flex items-center justify-center gap-2 bg-[#1f3d2b] px-4 py-3 font-black text-white">
                <Plus size={18} />
                Add charity
              </button>
            </form>
            <div className="grid gap-3 md:grid-cols-3">
              {state.charities.map(charity => (
                <div key={charity.id} className="border border-black/10 p-4">
                  <p className="font-black">{charity.name}</p>
                  <p className="text-sm text-[#6b6253]">{charity.cause}</p>
                  <button
                    type="button"
                    onClick={() => update(current => deleteCharity(current, charity.id))}
                    className="mt-3 grid h-9 w-9 place-items-center bg-[#d95f3d] text-white"
                    title="Delete charity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'Winners' && (
          <Panel title="Winner verification">
            <div className="grid gap-3 md:grid-cols-2">
              {state.winnings.map(winner => (
                <div key={winner.id} className="border border-black/10 p-4">
                  <p className="text-sm font-bold text-[#6b6253]">{winner.matchType}-match winner</p>
                  <p className="text-3xl font-black">{formatCurrency(winner.amount)}</p>
                  <p className="mt-2 text-sm">Proof: {winner.proofName ?? 'Waiting for upload'}</p>
                  <button
                    type="button"
                    onClick={() => update(current => markPayoutCompleted(current, winner.id))}
                    className="mt-4 bg-[#1f3d2b] px-4 py-3 text-sm font-black text-white"
                  >
                    Mark payout complete
                  </button>
                </div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'Reports' && (
          <Panel title="Reports and analytics">
            <div className="grid gap-4 md:grid-cols-4">
              <Report label="Users" value={String(state.users.length)} />
              <Report label="Prize pool" value={formatCurrency(getTotalPrizePoolAmount(state))} />
              <Report label="Charity contribution" value={formatCurrency(getCharityContributionTotals(state))} />
              <Report label="Draws" value={String(state.draws.length)} />
            </div>
          </Panel>
        )}
      </section>
    </AppShell>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-2">
        <ShieldCheck className="text-[#1f3d2b]" size={22} />
        <h2 className="text-2xl font-black">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function Report({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#f4f1e8] p-5">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6b6253]">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  )
}
