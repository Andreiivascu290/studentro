'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function submitReview(
  sessionId: string,
  revieweeId: string,
  rating: number,
  comment: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Trebuie să fii autentificat')

  const { error } = await supabase.from('reviews').insert({
    session_id: sessionId,
    reviewer_id: user.id,
    reviewee_id: revieweeId,
    rating,
    comment: comment.trim() || null,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/calendar')
  revalidatePath('/profile')
}
