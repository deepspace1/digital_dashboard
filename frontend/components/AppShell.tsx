import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, type ReactNode } from 'react'
import {
  BarChart3,
  Gift,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Trophy,
} from 'lucide-react'
import { usePlatform } from '../lib/usePlatform'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/scores', label: 'Scores', icon: Trophy },
  { href: '/charities', label: 'Charities', icon: HeartHandshake },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
]

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { mode, ready, session, signOut } = usePlatform()

  useEffect(() => {
    if (ready && !session) {
      router.replace('/login')
    }
  }, [ready, router, session])

  async function handleSignOut() {
    await signOut()
    router.push('/login')
  }

  if (!ready || !session) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f1e8] px-4 text-center text-[#6b6253]">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.24em]">Digital Horses</p>
          <p className="mt-3 text-lg font-semibold">Preparing your workspace...</p>
        </div>
      </div>
    )
  }

  const filteredNavItems = session.role === 'admin'
    ? navItems
    : navItems.filter(item => item.href !== '/admin')

  return (
    <div className="min-h-screen bg-[#f4f1e8] text-[#181713]">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[#f4f1e8]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center bg-[#1f3d2b] text-white">
              <Gift size={20} />
            </span>
            <span>
              <span className="block text-sm uppercase tracking-[0.24em] text-[#6b6253]">Digital</span>
              <span className="block text-xl font-black leading-none">Horses</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {filteredNavItems.map(item => {
              const Icon = item.icon
              const active = router.pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold transition ${
                    active ? 'bg-[#1f3d2b] text-white' : 'text-[#3e382f] hover:bg-black/5'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-black">{session.fullName}</p>
              <p className="text-xs uppercase tracking-[0.14em] text-[#6b6253]">
                {session.role} · {mode === 'local' ? 'Local mode' : 'Supabase-assisted'}
              </p>
            </div>
            <Link href="/" className="hidden border border-black/10 px-3 py-2 text-sm font-semibold sm:flex">
              <Home size={16} />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 bg-[#d95f3d] px-3 py-2 text-sm font-bold text-white"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        <nav className={`grid border-t border-black/10 md:hidden ${filteredNavItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {filteredNavItems.map(item => {
            const Icon = item.icon
            const active = router.pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-2 py-2 text-[11px] font-semibold ${
                  active ? 'bg-[#1f3d2b] text-white' : 'text-[#4d463c]'
                }`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </header>
      <main>{children}</main>
      <footer className="border-t border-black/10 px-4 py-6 text-center text-sm text-[#6b6253]">
        <span className="inline-flex items-center gap-2">
          <BarChart3 size={16} />
          {mode === 'local'
            ? 'Local product mode is active, including signup, login, scores, charities, and admin controls.'
            : 'Supabase-assisted auth is active while the full product experience stays available locally.'}
        </span>
      </footer>
    </div>
  )
}
