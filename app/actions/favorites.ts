'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'

export async function toggleFavorite(listingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  const { data: existing, error: lookupError } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('listing_id', listingId)
    .maybeSingle()

  if (lookupError) throw new Error(lookupError.message)

  const { error } = existing
    ? await supabase.from('favorites').delete().eq('id', existing.id)
    : await supabase.from('favorites').insert({ user_id: user.id, listing_id: listingId })

  if (error) throw new Error(error.message)

  revalidatePath('/feed')
  revalidatePath('/favorites')
}
