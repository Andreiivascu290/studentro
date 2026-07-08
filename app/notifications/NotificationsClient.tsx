'use client'

import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

type Notification = {
  id: string
  type: string
  title: string
  body: string
  data: { listing_id?: string }
  is_read: boolean
  created_at: string
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (m < 1) return 'Acum'
  if (m < 60) return `${m} min în urmă`
  if (h < 24) return `${h}h în urmă`
  if (d < 7) return `${d} zile în urmă`
  return new Date(dateStr).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })
}

const TYPE_LABELS: Record<string, string> = {
  session_booked: 'Rezervare',
  new_favorite: 'Favorite',
}

export default function NotificationsClient({
  initialNotifications,
  userId,
}: {
  initialNotifications: Notification[]
  userId: string
}) {
  const [notifications, setNotifications] = useState(initialNotifications)
  const supabase = createClient()

  const unread = notifications.filter(n => !n.is_read).length

  useEffect(() => {
    const channel = supabase
      .channel(`notif-page:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        payload => setNotifications(prev => [payload.new as Notification, ...prev])
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  async function markRead(id: string) {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  }

  async function markAllRead() {
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false)
  }

  function getHref(n: Notification) {
    if (n.data?.listing_id) return `/listing/${n.data.listing_id}`
    return '#'
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Notificări</h1>
          {unread > 0 && (
            <p className="text-sm text-slate-400 mt-0.5">{unread} necitite</p>
          )}
        </div>
        {unread > 0 && (
          <button
            onClick={markAllRead}
            className="px-4 py-2 text-sm font-medium text-blue-500 border border-blue-200 rounded-xl hover:bg-blue-50 transition-colors"
          >
            Marchează toate ca citite
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center py-20">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-slate-200 mb-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          <p className="text-slate-400">Nicio notificare încă</p>
          <p className="text-sm text-slate-300 mt-1">Vei fi notificat când cineva îți rezervă o sesiune sau îți salvează un anunț</p>
        </div>
      ) : (
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
          {notifications.map((n, i) => (
            <Link
              key={n.id}
              href={getHref(n)}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`flex items-start gap-4 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${i < notifications.length - 1 ? 'border-b border-slate-50 dark:border-slate-800' : ''} ${!n.is_read ? 'bg-blue-50/30 dark:bg-blue-900/20' : ''}`}
            >
              {/* Icon tip */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${n.type === 'session_booked' ? 'bg-green-100' : 'bg-pink-100'}`}>
                {n.type === 'session_booked' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-green-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-pink-500">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                  </svg>
                )}
              </div>

              {/* Conținut */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${n.type === 'session_booked' ? 'bg-green-100 text-green-700' : 'bg-pink-100 text-pink-600'}`}>
                    {TYPE_LABELS[n.type] ?? n.type}
                  </span>
                  <span className="text-xs text-slate-400">{timeAgo(n.created_at)}</span>
                </div>
                <p className={`text-sm ${!n.is_read ? 'font-semibold text-slate-800 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
                  {n.title}
                </p>
                <p className="text-sm text-slate-500 mt-0.5 leading-snug">{n.body}</p>
              </div>

              {/* Indicator necitit */}
              {!n.is_read && (
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
              )}
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
