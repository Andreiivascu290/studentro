import FeedContent from '@/components/FeedContent'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

export default async function FeedPage() {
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

  // If no listings match specialization, skip the main query
  const noResults = specializationListingIds !== null && specializationListingIds.length === 0

  let query = supabase
    .from('listings')
    .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
    .eq('is_active', true)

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

        <FeedContent listings={(listings ?? []) as any} favoriteIds={favoriteIds} />
      </main>
    </>
  )
}
