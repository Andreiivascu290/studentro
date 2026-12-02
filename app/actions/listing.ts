'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'

/** Throws the database error of a query result, if any. */
function throwIfError({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message)
}

export async function createListing(data: {
  title: string
  description: string
  type: 'material' | 'tutoring' | 'study_group' | 'project'
  price: number | null
  faculty_id: string | null
  institution_id: string | null
  targetAll: boolean
  facultyIds: string[]
  targetAllSpecializations: boolean
  specializationIds: string[]
  timeslots?: Array<{ starts_at: string; ends_at: string; max_participants: number }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  const { targetAll, facultyIds, targetAllSpecializations, specializationIds, timeslots, ...listingData } = data

  const { data: listing, error } = await supabase
    .from('listings')
    .insert({ ...listingData, author_id: user.id })
    .select('id')
    .single()

  if (error) throw new Error(error.message)
  if (!listing) throw new Error('Listing created but ID not returned — check RLS policies')

  if (!targetAll && facultyIds.length > 0) {
    throwIfError(await supabase.from('listing_faculties').insert(
      facultyIds.map(fid => ({ listing_id: listing.id, faculty_id: fid }))
    ))
  }

  if (!targetAll && !targetAllSpecializations && specializationIds.length > 0) {
    throwIfError(await supabase.from('listing_specializations').insert(
      specializationIds.map(sid => ({ listing_id: listing.id, specialization_id: sid }))
    ))
  }

  if (timeslots && timeslots.length > 0) {
    throwIfError(await supabase.from('listing_timeslots').insert(
      timeslots.map(t => ({ listing_id: listing.id, ...t }))
    ))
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
    targetAllSpecializations: boolean
    specializationIds: string[]
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  const { data: listing } = await supabase
    .from('listings')
    .select('author_id')
    .eq('id', listingId)
    .single()

  if (listing?.author_id !== user.id) throw new Error('Unauthorized')

  throwIfError(
    await supabase
      .from('listings')
      .update({ title: data.title, description: data.description, price: data.price, updated_at: new Date().toISOString() })
      .eq('id', listingId),
  )

  // Note: the targeting is replaced in several steps, not atomically. If a
  // later step fails the error is thrown, but earlier steps stay applied.
  throwIfError(await supabase.from('listing_faculties').delete().eq('listing_id', listingId))
  throwIfError(await supabase.from('listing_specializations').delete().eq('listing_id', listingId))

  if (!data.targetAll && data.facultyIds.length > 0) {
    throwIfError(await supabase.from('listing_faculties').insert(
      data.facultyIds.map(fid => ({ listing_id: listingId, faculty_id: fid }))
    ))
  }

  if (!data.targetAll && !data.targetAllSpecializations && data.specializationIds.length > 0) {
    throwIfError(await supabase.from('listing_specializations').insert(
      data.specializationIds.map(sid => ({ listing_id: listingId, specialization_id: sid }))
    ))
  }

  redirect(`/listing/${listingId}`)
}

export async function deleteListing(listingId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')
  if (await isSuspended(supabase, user.id)) return { error: SUSPENDED_MESSAGE }

  const { error } = await supabase.rpc('delete_own_listing', { p_listing_id: listingId })

  if (error) return { error: error.message }

  redirect('/profile')
}
