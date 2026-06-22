import CalendarClient from '@/components/CalendarClient'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function CalendarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: sessions, error: sessionsError } = await supabase
    .from('sessions')
    .select(`
      id, scheduled_at, status, tutor_id, student_id,
      listing:listings(id, title, type),
      tutor:profiles!tutor_id(full_name),
      student:profiles!student_id(full_name)
    `)
    .or(`student_id.eq.${user.id},tutor_id.eq.${user.id}`)
    .neq('status', 'cancelled')
    .order('scheduled_at', { ascending: true })

  if (sessionsError) console.error('[calendar]', sessionsError.message)

  return (
    <>
      <Navbar />
      <CalendarClient sessions={(sessions ?? []) as any} userId={user.id} />
    </>
  )
}
