import HeartButton from '@/components/HeartButton'
import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'

const SLUG_MAP: Record<string, { dbValue: string; label: string; badgeClass: string }> = {
  materiale: { dbValue: 'material',    label: 'Materiale',        badgeClass: 'bg-blue-100 text-blue-700' },
  meditatii: { dbValue: 'tutoring',    label: 'Meditații',         badgeClass: 'bg-green-100 text-green-700' },
  grupuri:   { dbValue: 'study_group', label: 'Grupuri de studiu', badgeClass: 'bg-purple-100 text-purple-700' },
  proiecte:  { dbValue: 'project',     label: 'Proiecte',          badgeClass: 'bg-orange-100 text-orange-700' },
}

export default async function TypeFeedPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params
  const section = SLUG_MAP[type]
  if (!section) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: listings }, { data: favRows }] = await Promise.all([
    supabase
      .from('listings')
      .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
      .eq('is_active', true)
      // RLS still shows authors their own blocked listings; keep them out of the feed.
      .eq('blocked_by_admin', false)
      .eq('type', section.dbValue)
      .order('created_at', { ascending: false }),
    supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id),
  ])

  const favoriteIds = new Set(favRows?.map(r => r.listing_id) ?? [])

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/feed" className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
            </svg>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-800">{section.label}</h1>
            <span className={`text-sm font-semibold px-2.5 py-0.5 rounded-full ${section.badgeClass}`}>
              {listings?.length ?? 0}
            </span>
          </div>
        </div>

        {/* Lista anunturi */}
        {!listings || listings.length === 0 ? (
          <div className="text-center py-24 rounded-2xl border border-dashed border-slate-200 text-slate-400">
            <p className="text-lg font-medium mb-1">Niciun anunț momentan</p>
            <p className="text-sm">Fii primul care postează în această categorie</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {listings.map((listing: any) => (
              <div key={listing.id} className="relative">
                <ListingCard {...listing} />
                <HeartButton listingId={listing.id} isFavorited={favoriteIds.has(listing.id)} />
              </div>
            ))}
          </div>
        )}

      </main>
    </>
  )
}
