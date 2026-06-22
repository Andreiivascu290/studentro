import CalendarClient from '@/components/CalendarClient'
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

  return (
    <>
      <Navbar />
      <CalendarClient sessions={sessions as any} userId={user.id} />
    </>
  )
}
