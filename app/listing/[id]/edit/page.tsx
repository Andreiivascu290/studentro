import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import EditListingForm from './EditListingForm'

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: listing } = await supabase
    .from('listings')
    .select('*, listing_faculties(faculty_id), listing_specializations(specialization_id)')
    .eq('id', id)
    .eq('is_active', true)
    .single()

  if (!listing) notFound()
  if (listing.author_id !== user.id) redirect(`/listing/${id}`)

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id')
    .eq('id', user.id)
    .single()

  const [{ data: faculties }, { data: timeslotsRaw }] = await Promise.all([
    supabase
      .from('faculties')
      .select('id, name, specializations(id, name, level)')
      .eq('institution_id', profile?.institution_id ?? '')
      .order('name'),
    (listing.type === 'tutoring' || listing.type === 'study_group')
      ? supabase.rpc('get_timeslots_for_listing', { p_listing_id: id })
      : Promise.resolve({ data: [] }),
  ])

  const currentFacultyIds = (listing.listing_faculties as { faculty_id: string }[]).map(lf => lf.faculty_id)
  const currentSpecializationIds = (listing.listing_specializations as { specialization_id: string }[]).map(ls => ls.specialization_id)
  const existingTimeslots = (timeslotsRaw ?? []).map((t: any) => ({
    id: t.id,
    starts_at: t.starts_at,
    ends_at: t.ends_at,
    max_participants: t.max_participants,
    bookings_count: Number(t.bookings_count),
  }))

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Editează anunțul</h1>
        <EditListingForm
          listing={listing}
          faculties={faculties ?? []}
          currentFacultyIds={currentFacultyIds}
          currentSpecializationIds={currentSpecializationIds}
          existingTimeslots={existingTimeslots}
        />
      </main>
    </>
  )
}
