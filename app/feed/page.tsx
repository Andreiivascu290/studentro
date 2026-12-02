import type { Metadata } from 'next'
import FeedFilters from '@/components/FeedFilters'
import FeedSection from '@/components/FeedSection'
import HeartButton from '@/components/HeartButton'
import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

export const metadata: Metadata = {
  title: 'Feed',
  description: 'Descoperă anunțuri de meditații, materiale, grupuri de studiu și proiecte de la colegii tăi.',
}

const TYPE_SECTIONS = [
  { value: 'material',    label: 'Materiale',        id: 'materiale', badgeClass: 'bg-blue-100 text-blue-700',     dotClass: 'bg-blue-500' },
  { value: 'tutoring',    label: 'Meditații',         id: 'meditatii', badgeClass: 'bg-green-100 text-green-700',   dotClass: 'bg-green-500' },
  { value: 'study_group', label: 'Grupuri de studiu', id: 'grupuri',   badgeClass: 'bg-purple-100 text-purple-700', dotClass: 'bg-purple-500' },
  { value: 'project',     label: 'Proiecte',          id: 'proiecte',  badgeClass: 'bg-orange-100 text-orange-700', dotClass: 'bg-orange-500' },
]

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string; type?: string; price?: string
    institution_id?: string; faculty_id?: string; specialization_id?: string
  }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: institutions }] = await Promise.all([
    supabase.from('profiles').select('full_name, institution_id').eq('id', user.id).single(),
    supabase.from('institutions').select('id, name, city').order('name'),
  ])

  if (!profile?.institution_id) redirect('/onboarding')

  const {
    q = '', type = '', price = '',
    institution_id = '', faculty_id = '', specialization_id = '',
  } = await searchParams

  const hasFilters = !!(q || type || price || institution_id || faculty_id || specialization_id)

  // Specializare: resolve listing IDs via junction table first
  let specializationListingIds: string[] | null = null
  if (specialization_id) {
    const { data: lsRows } = await supabase
      .from('listing_specializations')
      .select('listing_id')
      .eq('specialization_id', specialization_id)
    specializationListingIds = lsRows?.map(r => r.listing_id) ?? []
  }

  const noResults = specializationListingIds !== null && specializationListingIds.length === 0

  let query = supabase
    .from('listings')
    .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
    .eq('is_active', true)
    // RLS still shows authors their own blocked listings; keep them out of the feed.
    .eq('blocked_by_admin', false)

  if (!noResults) {
    if (q)              query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`) as typeof query
    if (type)           query = query.eq('type', type) as typeof query
    if (institution_id) query = query.eq('institution_id', institution_id) as typeof query
    if (faculty_id)     query = query.eq('faculty_id', faculty_id) as typeof query
    if (specializationListingIds) query = query.in('id', specializationListingIds) as typeof query
    if (price === 'free')        query = query.or('price.is.null,price.eq.0') as typeof query
    else if (price === '50')     query = query.or('price.is.null,price.lte.50') as typeof query
    else if (price === '100')    query = query.or('price.is.null,price.lte.100') as typeof query
  }

  const [{ data: listings, error: listingsError }, { data: favRows }] = await Promise.all([
    noResults
      ? Promise.resolve({ data: [], error: null })
      : query.order('created_at', { ascending: false }),
    supabase.from('favorites').select('listing_id').eq('user_id', user.id),
  ])

  if (listingsError) console.error('[feed]', listingsError.message)

  const favoriteIds = favRows?.map(r => r.listing_id) ?? []
  const allListings = listings ?? []

  const grouped = Object.fromEntries(
    TYPE_SECTIONS.map(s => [s.value, allListings.filter(l => l.type === s.value)])
  )

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            Bine ai venit, <span className="text-blue-500">{profile.full_name}</span>
          </h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Descoperă ce au postat colegii tăi</p>
        </div>

        <Suspense>
          <FeedFilters
            institutions={institutions ?? []}
            resultCount={hasFilters ? allListings.length : undefined}
          />
        </Suspense>

        {hasFilters ? (
          allListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-slate-200 mb-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <p className="text-slate-400 dark:text-slate-500">Niciun anunț nu corespunde filtrelor tale</p>
              <p className="text-sm text-slate-300 dark:text-slate-600 mt-1">Încearcă să modifici criteriile de căutare</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allListings.map(listing => (
                <div key={listing.id} className="relative">
                  <ListingCard {...listing} />
                  <HeartButton listingId={listing.id} isFavorited={favoriteIds.includes(listing.id)} />
                </div>
              ))}
            </div>
          )
        ) : (
          <>
            <div className="flex gap-3 mb-10 overflow-x-auto pb-1">
              {TYPE_SECTIONS.map(s => (
                <a
                  key={s.value}
                  href={`#${s.id}`}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/60 dark:hover:bg-slate-700 hover:shadow-sm transition-all"
                >
                  <span className={`w-2 h-2 rounded-full ${s.dotClass}`} />
                  {s.label}
                </a>
              ))}
            </div>

            <div className="space-y-12">
              {TYPE_SECTIONS.map(s => (
                <FeedSection
                  key={s.value}
                  id={s.id}
                  title={s.label}
                  listings={grouped[s.value] as any}
                  badgeClass={s.badgeClass}
                  favoriteIds={favoriteIds}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </>
  )
}
