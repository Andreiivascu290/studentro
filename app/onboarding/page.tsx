import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingForm from './OnboardingForm'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id')
    .eq('id', user.id)
    .single()

  if (profile?.institution_id) redirect('/feed')

  const { data: institutions } = await supabase
    .from('institutions')
    .select('id, name, city')
    .order('name')

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <OnboardingForm institutions={institutions ?? []} />
    </main>
  )
}
