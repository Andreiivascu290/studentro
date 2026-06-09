import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

const TYPE_FILTERS = [
  { value: '', label: 'Toate' },
  { value: 'material', label: 'Materiale' },
  { value: 'tutoring', label: 'Meditații' },
  { value: 'study_group', label: 'Grupuri' },
  { value: 'project', label: 'Proiecte' },
]

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, institution_id')
    .eq('id', user.id)
    .single()

  if (!profile?.institution_id) redirect('/onboarding')

  const { type } = await searchParams

  let query = supabase
    .from('listings')
    .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (type) query = query.eq('type', type)

  const { data: listings, error: listingsError } = await query
  if (listingsError) console.error('[feed]', listingsError.message)

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-gray-900">Bine ai venit, {profile.full_name}</h1>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {TYPE_FILTERS.map(f => (
            <a
              key={f.value}
              href={f.value ? `/feed?type=${f.value}` : '/feed'}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                (type ?? '') === f.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {f.label}
            </a>
          ))}
        </div>

        {listings && listings.length > 0 ? (
          <div className="space-y-3">
            {listings.map(listing => (
              <ListingCard key={listing.id} {...listing} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-1">Niciun anunț momentan</p>
            <p className="text-sm">Fii primul care publică!</p>
          </div>
        )}
      </main>
    </>
  )
}
