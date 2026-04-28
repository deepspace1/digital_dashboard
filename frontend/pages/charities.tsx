import Image from 'next/image'
import { useMemo, useState } from 'react'
import { Check, HeartHandshake, Search } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import {
  getSelectedCharity,
  makeIndependentDonation,
  searchCharities,
  selectCharity,
  updateCharityContributionPercentage,
} from '../lib/prdFunctions'
import { usePlatform } from '../lib/usePlatform'

export async function getServerSideProps() {
  return { props: {} }
}

export default function CharitiesPage() {
  const { state, update } = usePlatform()
  const [query, setQuery] = useState('')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [donationAmount, setDonationAmount] = useState(25)
  const [message, setMessage] = useState('')

  const charities = useMemo(() => {
    if (!state) return []
    return searchCharities(state, query).filter(charity => !featuredOnly || charity.featured)
  }, [featuredOnly, query, state])

  if (!state) return null

  const selected = getSelectedCharity(state)

  return (
    <AppShell>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <div className="bg-[#1f3d2b] p-6 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f7c948]">Charity engine</p>
            <h1 className="mt-3 text-4xl font-black">Your subscription has a direction.</h1>
            <div className="mt-6 overflow-hidden bg-white text-[#181713]">
              <div className="relative h-56 w-full">
                <Image src={selected.imageUrl} alt={selected.name} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 40vw" />
              </div>
              <div className="p-5">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#d95f3d]">Selected charity</p>
                <h2 className="mt-2 text-2xl font-black">{selected.name}</h2>
                <p className="mt-2 text-sm leading-6 text-[#6b6253]">{selected.description}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex flex-1 items-center gap-2 border border-black/10 px-3">
                <Search size={18} />
                <input
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search charity, cause, event"
                  className="w-full bg-transparent py-3 outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setFeaturedOnly(value => !value)}
                className={`px-4 py-3 text-sm font-black ${featuredOnly ? 'bg-[#181713] text-white' : 'border border-black/10'}`}
              >
                Featured
              </button>
            </div>

            <div className="mt-5">
              <label className="text-sm font-black">Donation percentage: {state.charityPercentage}%</label>
              <input
                type="range"
                min={10}
                max={100}
                value={state.charityPercentage}
                onChange={event => {
                  update(current => updateCharityContributionPercentage(current, Number(event.target.value)))
                  setMessage('')
                }}
                className="mt-3 w-full accent-[#d95f3d]"
              />
            </div>

            <div className="mt-6 border border-black/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black">Independent donation</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#9a563f]">Boost the selected charity instantly</p>
                </div>
                <HeartHandshake className="text-[#1f3d2b]" />
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="number"
                  min={5}
                  value={donationAmount}
                  onChange={event => setDonationAmount(Number(event.target.value))}
                  className="border border-black/10 px-4 py-3 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    update(current => makeIndependentDonation(current, selected.id, donationAmount))
                    setMessage(`Donated $${donationAmount} to ${selected.name}.`)
                  }}
                  className="bg-[#1f3d2b] px-4 py-3 text-sm font-black text-white"
                >
                  Donate now
                </button>
              </div>
              {message && <p className="mt-3 text-sm font-bold text-[#1f3d2b]">{message}</p>}
            </div>

            <div className="mt-6">
              <p className="text-sm font-black">Upcoming community events</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selected.events.map(event => (
                  <span key={event} className="border border-black/10 px-3 py-2 text-sm font-semibold">
                    {event}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {charities.map(charity => {
                const active = charity.id === state.selectedCharityId
                return (
                  <article key={charity.id} className="border border-black/10">
                    <div className="relative h-36 w-full">
                      <Image src={charity.imageUrl} alt={charity.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 30vw" />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a563f]">{charity.cause}</p>
                          <h3 className="mt-1 text-xl font-black">{charity.name}</h3>
                        </div>
                        {active && <Check className="text-[#1f3d2b]" />}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[#6b6253]">{charity.description}</p>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-sm font-bold">
                          <HeartHandshake size={16} />
                          ${charity.raised.toLocaleString()} raised
                        </span>
                        <button
                          type="button"
                          onClick={() => update(current => selectCharity(current, charity.id))}
                          className={active ? 'bg-[#1f3d2b] px-3 py-2 text-sm font-black text-white' : 'border border-black/10 px-3 py-2 text-sm font-black'}
                        >
                          {active ? 'Selected' : 'Choose'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
