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
  targetAll: boolean
  facultyIds: string[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { targetAll, facultyIds, ...listingData } = data

  const { data: listing, error } = await supabase
    .from('listings')
    .insert({ ...listingData, author_id: user.id })
    .select('id')
    .single()

  if (error) throw new Error(error.message)
  if (!listing) throw new Error('Listing created but ID not returned — check RLS policies')

  if (!targetAll && facultyIds.length > 0) {
    await supabase.from('listing_faculties').insert(
      facultyIds.map(fid => ({ listing_id: listing.id, faculty_id: fid }))
    )
  }

  redirect(`/listing/${listing.id}`)
}

export async function updateListing(
  listingId: string,
  data: {
    title: string
    description: string
    price: number | null
    targetAll: boolean
    facultyIds: string[]
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: listing } = await supabase
    .from('listings')
    .select('author_id')
    .eq('id', listingId)
    .single()

  if (listing?.author_id !== user.id) throw new Error('Unauthorized')

  await supabase
    .from('listings')
    .update({ title: data.title, description: data.description, price: data.price, updated_at: new Date().toISOString() })
    .eq('id', listingId)

  await supabase.from('listing_faculties').delete().eq('listing_id', listingId)

  if (!data.targetAll && data.facultyIds.length > 0) {
    await supabase.from('listing_faculties').insert(
      data.facultyIds.map(fid => ({ listing_id: listingId, faculty_id: fid }))
    )
  }

  redirect(`/listing/${listingId}`)
}

export async function deleteListing(listingId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { error } = await supabase
    .from('listings')
    .update({ is_active: false })
    .eq('id', listingId)
    .eq('author_id', user.id)

  if (error) return { error: error.message }

  redirect('/profile')
}
