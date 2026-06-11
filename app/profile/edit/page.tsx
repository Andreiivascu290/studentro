import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import EditProfileForm from './EditProfileForm'

export default async function EditProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, bio, mode, avatar_url, banner_color, banner_url, institution_id, faculty_id, specialization_id, year_of_study, verification_type')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/onboarding')

  const { data: institutions } = await supabase
    .from('institutions')
    .select('id, name, city')
    .order('name')

  let initialFaculties: { id: string; name: string }[] = []
  if (profile.institution_id) {
    const { data } = await supabase
      .from('faculties')
      .select('id, name')
      .eq('institution_id', profile.institution_id)
      .order('name')
    initialFaculties = data ?? []
  }

  let initialSpecializations: { id: string; name: string; level: string }[] = []
  if (profile.faculty_id) {
    const { data } = await supabase
      .from('specializations')
      .select('id, name, level')
      .eq('faculty_id', profile.faculty_id)
      .order('name')
    initialSpecializations = data ?? []
  }

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Editează profilul</h1>
        <EditProfileForm
          profile={profile}
          userId={user.id}
          institutions={institutions ?? []}
          initialFaculties={initialFaculties}
          initialSpecializations={initialSpecializations}
        />
      </main>
    </>
  )
}
