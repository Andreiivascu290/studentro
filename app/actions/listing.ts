'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function createListing(data: {
  title: string
  description: string
  type: 'material' | 'tutoring' | 'study_group' | 'project'
  price: number | null
  faculty_id: string | null
  institution_id: string | null
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: listing, error } = await supabase
    .from('listings')
    .insert({ ...data, author_id: user.id })
    .select('id')
    .single()

  if (error) throw new Error(error.message)

  redirect(`/listing/${listing.id}`)
}
