'use server'

import { newSessionEmail } from '@/lib/emails'
import { FROM, resend } from '@/lib/resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'https://studentro.netlify.app'

export async function bookSession(listingId: string, scheduledAt: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Trebuie să fii autentificat.' }
  if (await isSuspended(supabase, user.id)) return { error: SUSPENDED_MESSAGE }

  // The tutor is always the listing's author, read on the server — never a
  // value sent by the client.
  const { data: listing } = await supabase
    .from('listings')
    .select('author_id')
    .eq('id', listingId)
    .maybeSingle()

  if (!listing) return { error: 'Anunțul nu a fost găsit.' }

  const tutorId: string = listing.author_id
  if (user.id === tutorId) return { error: 'Nu poți rezerva propria sesiune.' }

  const { error } = await supabase.from('sessions').insert({
    listing_id: listingId,
    student_id: user.id,
    tutor_id: tutorId,
    scheduled_at: scheduledAt,
  })

  if (error) return { error: 'A apărut o eroare. Încearcă din nou.' }

  revalidatePath('/calendar')

  // Trimite email tutorului — fără await ca să nu blocheze răspunsul
  notifyTutorOfBooking({ listingId, tutorId, studentId: user.id, scheduledAt }).catch(console.error)

  return { success: true }
}

async function notifyTutorOfBooking({
  listingId, tutorId, studentId, scheduledAt,
}: {
  listingId: string; tutorId: string; studentId: string; scheduledAt: string
}) {
  try {
    const admin = createAdminClient()

    const [
      { data: { user: tutorUser } },
      { data: tutorProfile },
      { data: studentProfile },
      { data: listing },
    ] = await Promise.all([
      admin.auth.admin.getUserById(tutorId),
      admin.from('profiles').select('full_name').eq('id', tutorId).single(),
      admin.from('profiles').select('full_name').eq('id', studentId).single(),
      admin.from('listings').select('title').eq('id', listingId).single(),
    ])

    if (!tutorUser?.email) return

    const { subject, html } = newSessionEmail({
      studentName: studentProfile?.full_name ?? 'Un student',
      listingTitle: listing?.title ?? 'Anunțul tău',
      scheduledAt,
      calendarUrl: `${BASE}/calendar`,
    })

    await resend.emails.send({
      from: FROM,
      to: tutorUser.email,
      subject,
      html,
    })
  } catch (err) {
    console.error('[notify session]', err)
  }
}
