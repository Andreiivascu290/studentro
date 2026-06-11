'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function bookSession(listingId: string, tutorId: string, scheduledAt: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Trebuie să fii autentificat.' }

  if (user.id === tutorId) return { error: 'Nu poți rezerva propria sesiune.' }

  const { error } = await supabase.from('sessions').insert({
    listing_id: listingId,
    student_id: user.id,
    tutor_id: tutorId,
    scheduled_at: scheduledAt,
  })

  if (error) return { error: 'A apărut o eroare. Încearcă din nou.' }

  revalidatePath('/calendar')
  return { success: true }
}
