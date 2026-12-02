'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'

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
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  // The type is self-declared only until the admin verifies the profile.
  const { data: current } = await supabase
    .from('profiles')
    .select('verification_status')
    .eq('id', user.id)
    .maybeSingle()

  const { verification_type, ...rest } = data
  const update = current?.verification_status === 'verified' ? rest : { ...rest, verification_type }

  const { error } = await supabase
    .from('profiles')
    .update(update)
    .eq('id', user.id)

  if (error) throw new Error(error.message)

  redirect('/feed')
}

export async function updateProfile(data: {
  full_name: string
  bio: string | null
  mode: 'consumer' | 'provider' | 'both'
  avatar_url: string | null
  banner_color: string
  banner_url: string | null
  institution_id: string | null
  faculty_id: string | null
  specialization_id: string | null
  year_of_study: number | null
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  const { error } = await supabase
    .from('profiles')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', user.id)

  if (error) throw new Error(error.message)

  redirect('/profile')
}
