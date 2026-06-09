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
    .select('full_name, bio, mode, avatar_url, banner_color, banner_url')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/onboarding')

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Editează profilul</h1>
        <EditProfileForm profile={profile} userId={user.id} />
      </main>
    </>
  )
}
