import type { Metadata } from 'next'
import CalendarClient from '@/components/CalendarClient'

export const metadata: Metadata = { title: 'Calendar meditații' }
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function CalendarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: sessionsRaw } = await supabase
    .from('sessions')
    .select('id, scheduled_at, status, tutor_id, student_id, listing:listings(id, title, type)')
    .or(`student_id.eq.${user.id},tutor_id.eq.${user.id}`)
    .neq('status', 'cancelled')
    .order('scheduled_at', { ascending: true })

  const userIds = [...new Set([
    ...(sessionsRaw?.map(s => s.tutor_id) ?? []),
    ...(sessionsRaw?.map(s => s.student_id) ?? []),
  ].filter(Boolean))]

  const { data: profilesData } = userIds.length > 0
    ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
    : { data: [] as { id: string; full_name: string }[] }

  const profileMap = new Map((profilesData ?? []).map(p => [p.id, p.full_name]))

  const sessions = (sessionsRaw ?? []).map(s => ({
    ...s,
    tutor: { full_name: profileMap.get(s.tutor_id) ?? '' },
    student: { full_name: profileMap.get(s.student_id) ?? '' },
  }))

  // Sesiunile trecute + confirmate pe care utilizatorul le poate recenza
  const now = new Date()
  const pastConfirmedIds = (sessionsRaw ?? [])
    .filter(s => s.status === 'confirmed' && new Date(s.scheduled_at) < now)
    .map(s => s.id)

  const { data: alreadyReviewed } = pastConfirmedIds.length > 0
    ? await supabase
        .from('reviews')
        .select('session_id')
        .eq('reviewer_id', user.id)
        .in('session_id', pastConfirmedIds)
    : { data: [] as { session_id: string }[] }

  const reviewedSet = new Set((alreadyReviewed ?? []).map(r => r.session_id))
  const reviewableIds = pastConfirmedIds.filter(id => !reviewedSet.has(id))

  return (
    <>
      <Navbar />
      <CalendarClient sessions={sessions as any} userId={user.id} reviewableIds={reviewableIds} />
    </>
  )
}
