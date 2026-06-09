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

  const { data: listing, error } = await supabase
    .from('listings')
    .select(`*, profiles!author_id(full_name), faculties!faculty_id(name)`)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()

  if (error) console.error('[listing detail]', error.message)
  if (!listing) notFound()

  const type = listing.type as keyof typeof TYPE_LABELS
  const date = new Date(listing.created_at).toLocaleDateString('ro-RO', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${TYPE_COLORS[type]}`}>
              {TYPE_LABELS[type]}
            </span>
            <span className="text-lg font-bold text-gray-900">
              {listing.price === null || listing.price === 0 ? 'Gratuit' : `${listing.price} RON`}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-3">{listing.title}</h1>

          <p className="text-gray-600 whitespace-pre-wrap mb-6">{listing.description}</p>

          <div className="border-t border-gray-100 pt-4 flex items-center justify-between text-sm text-gray-500">
            <div>
              <span className="font-medium text-gray-700">{(listing as any).profiles?.full_name}</span>
              {(listing as any).faculties && (
                <span> · {(listing as any).faculties.name.replace('Facultatea de ', '').replace('Facultatea ', '')}</span>
              )}
            </div>
            <span>{date}</span>
          </div>
        </div>
      </main>
    </>
  )
}
