import TimeslotList from '@/components/TimeslotList'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

const TYPE_LABELS = {
  material: 'Material',
  tutoring: 'Meditații',
  study_group: 'Grup de studiu',
  project: 'Proiect',
}

const TYPE_COLORS = {
  material: 'bg-blue-100 text-blue-700',
  tutoring: 'bg-green-100 text-green-700',
  study_group: 'bg-purple-100 text-purple-700',
  project: 'bg-orange-100 text-orange-700',
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: listing, error }, { data: { user } }] = await Promise.all([
    supabase
      .from('listings')
      .select(`*, profiles!author_id(id, full_name), faculties!faculty_id(name)`)
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle(),
    supabase.auth.getUser(),
  ])

  if (error) console.error('[listing detail]', error.message)
  if (!listing) notFound()

  const type = listing.type as keyof typeof TYPE_LABELS
  const date = new Date(listing.created_at).toLocaleDateString('ro-RO', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

  const authorId = (listing as any).profiles?.id
  const authorName = (listing as any).profiles?.full_name
  const isOwnListing = user?.id === authorId
  const hasTimeslots = type === 'tutoring' || type === 'study_group'

  let timeslots: any[] = []
  if (hasTimeslots) {
    const { data } = await supabase.rpc('get_timeslots_for_listing', { p_listing_id: id })
    timeslots = data ?? []
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className={`flex gap-6 ${hasTimeslots ? 'items-start' : ''}`}>

          {/* Detalii anunț */}
          <div className="flex-1 bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${TYPE_COLORS[type]}`}>
                {TYPE_LABELS[type]}
              </span>
              <span className="text-lg font-bold text-slate-800">
                {listing.price === null || listing.price === 0 ? 'Gratuit' : `${listing.price} RON / oră`}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 mb-3">{listing.title}</h1>

            <p className="text-slate-600 whitespace-pre-wrap mb-6">{listing.description}</p>

            <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-sm text-slate-500">
              <div>
                <span className="font-medium text-slate-700">{authorName}</span>
                {(listing as any).faculties && (
                  <span> · {(listing as any).faculties.name.replace('Facultatea de ', '').replace('Facultatea ', '')}</span>
                )}
              </div>
              <span>{date}</span>
            </div>
          </div>

          {/* Panou timeslots — meditații și grupuri de studiu */}
          {hasTimeslots && (
            <div className="w-80 flex-shrink-0">
              <TimeslotList
                initialSlots={timeslots}
                listingType={type as 'tutoring' | 'study_group'}
                isOwnListing={isOwnListing}
                isLoggedIn={!!user}
              />
            </div>
          )}
        </div>
      </main>
    </>
  )
}
