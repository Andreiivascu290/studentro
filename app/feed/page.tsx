import FeedContent from '@/components/FeedContent'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function FeedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, institution_id')
    .eq('id', user.id)
    .single()

  if (!profile?.institution_id) redirect('/onboarding')

  const [{ data: listings, error: listingsError }, { data: favRows }] = await Promise.all([
    supabase
      .from('listings')
      .select(`
        *,
        author:profiles!author_id(full_name),
        faculty:faculties!faculty_id(name, institution:institutions!institution_id(city))
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id),
  ])

  if (listingsError) console.error('[feed]', listingsError.message)

  const favoriteIds = favRows?.map(r => r.listing_id) ?? []

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-slate-800">
            Bine ai venit, <span className="text-blue-500">{profile.full_name}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Descoperă ce au postat colegii tăi</p>
        </div>

        <FeedContent listings={(listings ?? []) as any} favoriteIds={favoriteIds} />
      </main>
    </>
  )
}
