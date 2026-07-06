'use server'

import { createClient } from '@/lib/supabase/server'

export async function findOrCreateConversation(otherUserId: string, listingId?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Trebuie să fii autentificat')

  const { data, error } = await supabase.rpc('find_or_create_conversation', {
    p_other_user_id: otherUserId,
    p_listing_id: listingId ?? null,
  })
  if (error) throw new Error(error.message)
  return data as string
}
