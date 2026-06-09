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

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Feed</h1>
        <p className="text-gray-500 text-sm">Bine ai venit, {profile.full_name}</p>
      </div>
    </main>
  )
}
