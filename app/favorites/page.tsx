import type { Metadata } from 'next'
import FeedSection from '@/components/FeedSection'

export const metadata: Metadata = { title: 'Favorite' }
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'

const TYPE_SECTIONS = [
  { value: 'material',    label: 'Materiale',        id: 'fav-materiale', badgeClass: 'bg-blue-100 text-blue-700' },
  { value: 'tutoring',    label: 'Meditații',         id: 'fav-meditatii', badgeClass: 'bg-green-100 text-green-700' },
  { value: 'study_group', label: 'Grupuri de studiu', id: 'fav-grupuri',   badgeClass: 'bg-purple-100 text-purple-700' },
  { value: 'project',     label: 'Proiecte',          id: 'fav-proiecte',  badgeClass: 'bg-orange-100 text-orange-700' },
]

export default async function FavoritesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: favRows } = await supabase
    .from('favorites')
    .select(`listing:listings(*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name))`)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const listings = (favRows?.map(r => r.listing).filter(Boolean) ?? []) as any[]
  const favoriteIds = listings.map((l: any) => l.id)

  const grouped = Object.fromEntries(
    TYPE_SECTIONS.map(s => [s.value, listings.filter((l: any) => l.type === s.value)])
  )

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">

        <div className="mb-7">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-6 h-6 fill-red-500 stroke-red-500" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </svg>
            Favorite
          </h1>
          <p className="text-sm text-slate-400 mt-1">Anunțurile salvate de tine</p>
        </div>

        {listings.length > 0 ? (
          <div className="space-y-12">
            {TYPE_SECTIONS.map(s => (
              <FeedSection
                key={s.value}
                id={s.id}
                title={s.label}
                listings={grouped[s.value]}
                badgeClass={s.badgeClass}
                favoriteIds={favoriteIds}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 text-slate-200">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </svg>
            <p className="text-lg font-medium mb-1">Niciun anunț salvat</p>
            <p className="text-sm mb-6">Apasă iconița ♡ pe orice anunț pentru a-l salva</p>
            <Link href="/feed" className="text-sm text-blue-500 hover:text-blue-600 font-medium transition-colors">
              Explorează anunțuri →
            </Link>
          </div>
        )}

      </main>
    </>
  )
}
