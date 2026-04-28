import Head from 'next/head'
import Link from 'next/link'
import { ArrowRight, CircleDollarSign, HeartHandshake, Trophy } from 'lucide-react'
import { usePlatform } from '../lib/usePlatform'

const heroImage = 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=1800&q=85'

export default function Home() {
  const { session } = usePlatform()

  return (
    <div className="min-h-screen bg-[#f4f1e8] text-[#181713]">
      <Head>
        <title>Digital Horses | Golf Scores, Charity, Monthly Draws</title>
      </Head>
      <main>
        <section
          className="relative min-h-[88vh] bg-cover bg-center px-4 py-6 sm:px-6"
          style={{ backgroundImage: `linear-gradient(90deg, rgba(24,23,19,.88), rgba(24,23,19,.48), rgba(24,23,19,.16)), url(${heroImage})` }}
        >
          <nav className="mx-auto flex max-w-7xl items-center justify-between text-white">
            <Link href="/" className="text-2xl font-black">Digital Horses</Link>
            <div className="flex items-center gap-2">
              <Link href={session ? '/dashboard' : '/login'} className="border border-white/40 px-4 py-2 text-sm font-bold backdrop-blur">
                {session ? 'Dashboard' : 'Login'}
              </Link>
              <Link href={session ? '/dashboard' : '/signup'} className="bg-[#d95f3d] px-4 py-2 text-sm font-bold">
                {session ? 'Open App' : 'Create Account'}
              </Link>
            </div>
          </nav>
          <div className="mx-auto flex max-w-7xl flex-col justify-end pt-24 text-white sm:pt-36">
            <div className="max-w-3xl">
              <p className="mb-4 inline-flex bg-white/15 px-3 py-2 text-sm font-bold backdrop-blur">Monthly draws powered by Stableford scores</p>
              <h1 className="text-5xl font-black leading-[0.95] sm:text-7xl lg:text-8xl">Digital Horses</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-white/88 sm:text-xl">
                A subscription golf platform where players track scores, back a charity, and compete in monthly reward draws.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={session ? '/dashboard' : '/login'} className="inline-flex items-center justify-center gap-2 bg-[#f7c948] px-5 py-3 font-black text-[#181713]">
                  {session ? 'Return to dashboard' : 'Use seeded login'}
                  <ArrowRight size={18} />
                </Link>
                <Link href="/charities" className="inline-flex items-center justify-center gap-2 border border-white/40 px-5 py-3 font-bold backdrop-blur">
                  Explore charities
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:px-6 md:grid-cols-3">
          {[
            { icon: Trophy, label: 'Scores', text: 'Latest five scores, one score per date, editable anytime.' },
            { icon: HeartHandshake, label: 'Impact', text: 'Choose a charity and set a donation percentage from 10% upward.' },
            { icon: CircleDollarSign, label: 'Rewards', text: 'Prize pools, jackpot rollover, and winner verification workflows.' },
          ].map(item => {
            const Icon = item.icon
            return (
              <article key={item.label} className="border border-black/10 bg-white p-5">
                <Icon className="mb-4 text-[#1f3d2b]" size={28} />
                <h2 className="text-xl font-black">{item.label}</h2>
                <p className="mt-2 text-sm leading-6 text-[#5d5549]">{item.text}</p>
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}
