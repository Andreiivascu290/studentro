'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { isSuspended } from '@/lib/suspension'

export async function bookTimeslot(timeslotId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'not_authenticated' }
  if (await isSuspended(supabase, user.id)) return { error: 'suspended' }

  const { error } = await supabase.rpc('book_timeslot', { p_timeslot_id: timeslotId })

  if (error) {
    const msg = error.message ?? ''
    if (msg.includes('cannot_book_own')) return { error: 'cannot_book_own' }
    if (msg.includes('slot_in_past')) return { error: 'slot_in_past' }
    if (msg.includes('slot_full')) return { error: 'slot_full' }
    if (msg.includes('already_booked')) return { error: 'already_booked' }
    if (msg.includes('slot_not_found')) return { error: 'slot_not_found' }
    if (msg.includes('suspended')) return { error: 'suspended' }
    return { error: 'unknown' }
  }

  revalidatePath('/calendar')
  return {}
}

export async function addTimeslotsToListing(
  listingId: string,
  slots: Array<{ starts_at: string; ends_at: string; max_participants: number }>
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'not_authenticated' }
  if (await isSuspended(supabase, user.id)) return { error: 'suspended' }

  const { data: listing } = await supabase
    .from('listings')
    .select('author_id')
    .eq('id', listingId)
    .single()

  if (listing?.author_id !== user.id) return { error: 'unauthorized' }

  const { error } = await supabase.from('listing_timeslots').insert(
    slots.map(s => ({ listing_id: listingId, ...s }))
  )

  if (error) return { error: error.message }

  revalidatePath(`/listing/${listingId}`)
  revalidatePath(`/listing/${listingId}/edit`)
  return {}
}

export async function deleteTimeslot(timeslotId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'not_authenticated' }
  if (await isSuspended(supabase, user.id)) return { error: 'suspended' }

  const { data: slot } = await supabase
    .from('listing_timeslots')
    .select('listing_id, listings!inner(author_id)')
    .eq('id', timeslotId)
    .single()

  const listing = (slot as { listings?: { author_id?: string } | null } | null)?.listings
  if (listing?.author_id !== user.id) return { error: 'unauthorized' }

  const { count } = await supabase
    .from('sessions')
    .select('id', { count: 'exact', head: true })
    .eq('timeslot_id', timeslotId)
    .neq('status', 'cancelled')

  if ((count ?? 0) > 0) return { error: 'has_bookings' }

  const { error } = await supabase.from('listing_timeslots').delete().eq('id', timeslotId)
  if (error) return { error: error.message }

  revalidatePath(`/listing/${slot!.listing_id}`)
  revalidatePath(`/listing/${slot!.listing_id}/edit`)
  return {}
}
