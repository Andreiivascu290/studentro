import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import MessagesBell from './MessagesBell'
import NotificationBell from './NotificationBell'
import ProfileDropdown from './ProfileDropdown'
import ThemeToggle from './ThemeToggle'
import { SUSPENDED_MESSAGE } from '@/lib/suspension'

export default async function Navbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let profile: { full_name: string; avatar_url: string | null; is_suspended: boolean | null } | null = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('full_name, avatar_url, is_suspended')
      .eq('id', user.id)
      .single()
    profile = data
  }

  const firstName = profile?.full_name?.split(' ')[0] ?? ''

  return (
    <>
    <nav className="bg-blue-50/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-blue-100 dark:border-slate-800 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href={user ? '/feed' : '/'} className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
          Student<span className="text-blue-500">RO</span>
        </Link>

        {user && profile ? (
          <div className="flex items-center gap-2">
            {/* Favorite — ascuns pe mobil, accesibil din meniu */}
            <Link
              href="/favorites"
              aria-label="Favorite"
              className="hidden sm:block p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-slate-800 transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </Link>

            {/* Mesaje */}
            <MessagesBell userId={user.id} />

            {/* Notificări */}
            <NotificationBell userId={user.id} />

            {/* Dark mode toggle */}
            <ThemeToggle />

            {/* Anunț nou */}
            <Link
              href="/listing/new"
              aria-label="Anunț nou"
              className="bg-blue-500 hover:bg-blue-400 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors shadow-sm shadow-blue-200"
            >
              <span className="hidden sm:inline">+ Anunț nou</span>
              <span className="sm:hidden" aria-hidden="true">+</span>
            </Link>

            {/* Profil dropdown */}
            <ProfileDropdown
              firstName={firstName}
              fullName={profile.full_name}
              avatarUrl={profile.avatar_url}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/auth/login" className="text-sm font-medium text-blue-500 hover:text-blue-600 transition-colors">
              Intră în cont
            </Link>
          </div>
        )}
      </div>
    </nav>
    {profile?.is_suspended && (
      <div role="alert" className="bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-900/40">
        <p className="max-w-5xl mx-auto px-4 py-2 text-sm text-red-700 dark:text-red-300">
          {SUSPENDED_MESSAGE} Poți naviga și citi conținutul, dar nu poți publica, rezerva, trimite mesaje sau modifica nimic.
        </p>
      </div>
    )}
    </>
  )
}
