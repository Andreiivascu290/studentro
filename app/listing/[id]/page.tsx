import type { Metadata } from 'next'
import ContactButton from '@/components/ContactButton'
import Navbar from '@/components/Navbar'
import ReportButton from '@/components/ReportButton'
import StarDisplay from '@/components/StarDisplay'
import TimeslotList from '@/components/TimeslotList'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('listings').select('title').eq('id', id).single()
  return { title: data?.title ?? 'Anunț' }
}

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

  // Rating autor
  const { data: authorReviewsData } = authorId
    ? await supabase
        .from('reviews')
        .select('rating')
        .eq('reviewee_id', authorId)
    : { data: null }

  const authorReviews = authorReviewsData ?? []
  const authorAvgRating = authorReviews.length
    ? authorReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / authorReviews.length
    : null

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Only the author can see a blocked listing (RLS hides it from everyone else). */}
        {listing.blocked_by_admin && user?.id === listing.author_id && (
          <div role="status" className="mb-4 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-900/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            Anunțul a fost blocat de administrator și nu este vizibil altor utilizatori.
          </div>
        )}
        <div className={`flex flex-col lg:flex-row gap-6 ${hasTimeslots ? 'lg:items-start' : ''}`}>

          {/* Detalii anunț */}
          <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${TYPE_COLORS[type]}`}>
                {TYPE_LABELS[type]}
              </span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {listing.price === null || listing.price === 0 ? 'Gratuit' : `${listing.price} RON / oră`}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3">{listing.title}</h1>

            <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap mb-6">{listing.description}</p>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <a href={`/profile/${authorId}`} className="font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {authorName}
                  </a>
                  {authorAvgRating !== null && (
                    <a href={`/profile/${authorId}#reviews`} className="flex items-center gap-1 hover:opacity-80 transition-opacity">
                      <StarDisplay rating={authorAvgRating} size="sm" />
                      <span className="text-xs text-slate-500">{authorAvgRating.toFixed(1)} ({authorReviews.length})</span>
                    </a>
                  )}
                </div>

                {(listing as any).faculties && (
                  <span className="text-xs">{(listing as any).faculties.name.replace('Facultatea de ', '').replace('Facultatea ', '')}</span>
                )}
              </div>
              <span>{date}</span>
            </div>

            {!isOwnListing && authorId && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex-1">
                  <ContactButton authorId={authorId} listingId={id} isLoggedIn={!!user} />
                </div>
                {user && <ReportButton listingId={id} />}
              </div>
            )}
          </div>

          {/* Panou timeslots — meditații și grupuri de studiu */}
          {hasTimeslots && (
            <div className="w-full lg:w-80 lg:flex-shrink-0">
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
