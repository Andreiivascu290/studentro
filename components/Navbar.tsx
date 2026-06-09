import { logout } from '@/app/actions/auth'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function Navbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href={user ? '/feed' : '/'} className="font-bold text-gray-900 text-lg">
          StudentRO
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link href="/profile" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                Profil
              </Link>
              <Link
                href="/listing/new"
                className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                + Anunț nou
              </Link>
              <form action={logout}>
                <button className="text-sm text-gray-500 hover:text-gray-800 transition-colors">
                  Ieșire
                </button>
              </form>
            </>
          ) : (
            <Link href="/auth/login" className="text-sm font-medium text-blue-600 hover:underline">
              Intră în cont
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}
