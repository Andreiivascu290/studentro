'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function completeOnboarding(data: {
  mode: 'consumer' | 'provider' | 'both'
  institution_id: string
  faculty_id: string
  specialization_id: string
  year_of_study?: number | null
  graduation_year?: number | null
  verification_type: 'none' | 'student' | 'alumni'
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { error } = await supabase
    .from('profiles')
    .update(data)
    .eq('id', user.id)

  if (error) throw new Error(error.message)

  redirect('/feed')
}
