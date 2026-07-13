import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = { title: 'Notificări' }
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NotificationsClient from './NotificationsClient'

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <>
      <Navbar />
      <NotificationsClient
        initialNotifications={notifications ?? []}
        userId={user.id}
      />
    </>
  )
}
