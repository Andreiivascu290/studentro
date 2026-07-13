import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ListingForm from './ListingForm'

export const metadata: Metadata = { title: 'Anunț nou' }

export default async function NewListingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('faculty_id, institution_id')
    .eq('id', user.id)
    .single()

  if (!profile?.institution_id) redirect('/onboarding')

  const { data: faculties } = await supabase
    .from('faculties')
    .select('id, name, specializations(id, name, level)')
    .eq('institution_id', profile.institution_id)
    .order('name')

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Anunț nou</h1>
        <ListingForm
          facultyId={profile.faculty_id}
          institutionId={profile.institution_id}
          faculties={faculties ?? []}
        />
      </main>
    </>
  )
}
