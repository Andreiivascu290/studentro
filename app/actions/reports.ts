'use server'

import { createClient } from '@/lib/supabase/server'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'

export async function submitReport({
  listingId,
  reportedUserId,
  reason,
}: {
  listingId?: string
  reportedUserId?: string
  reason: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Neautentificat')
  if (await isSuspended(supabase, user.id)) throw new Error(SUSPENDED_MESSAGE)

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    listing_id: listingId ?? null,
    reported_user_id: reportedUserId ?? null,
    reason,
  })

  if (error) throw new Error(error.message)
}
