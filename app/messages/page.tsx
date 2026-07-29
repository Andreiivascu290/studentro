import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = { title: 'Mesaje' }
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (m < 1) return 'Acum'
  if (m < 60) return `${m}m`
  if (h < 24) return `${h}h`
  if (d < 7) return `${d}z`
  return new Date(dateStr).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
}

type Conversation = {
  conversation_id: string
  other_user_id: string
  other_user_name: string
  other_user_avatar: string | null
  listing_id: string | null
  listing_title: string | null
  last_message_content: string | null
  last_message_at: string | null
  last_message_is_mine: boolean
  unread_count: number
}

export default async function MessagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: conversations } = await supabase.rpc('get_inbox') as { data: Conversation[] | null }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Mesaje</h1>

        {!conversations || conversations.length === 0 ? (
          <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center py-20 text-center px-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-slate-200 mb-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
            </svg>
            <p className="text-slate-400 font-medium">Nicio conversație încă</p>
            <p className="text-sm text-slate-300 mt-1">
              Deschide un anunț și apasă &quot;Contactează autorul&quot; pentru a începe o conversație
            </p>
          </div>
        ) : (
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            {conversations.map((conv, i) => (
              <Link
                key={conv.conversation_id}
                href={`/messages/${conv.conversation_id}`}
                className={`flex items-center gap-3.5 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                  i < conversations.length - 1 ? 'border-b border-slate-50 dark:border-slate-800' : ''
                } ${conv.unread_count > 0 ? 'bg-blue-50/30 dark:bg-blue-900/20' : ''}`}
              >
                {/* Avatar */}
                <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-slate-100">
                  {conv.other_user_avatar ? (
                    <img src={conv.other_user_avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                      <span className="text-white text-sm font-bold">{getInitials(conv.other_user_name)}</span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className={`text-sm font-semibold truncate ${conv.unread_count > 0 ? 'text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
                      {conv.listing_title
                        ? <>{conv.listing_title} <span className="font-normal text-slate-400 dark:text-slate-500">({conv.other_user_name})</span></>
                        : conv.other_user_name}
                    </span>
                    <span className="text-[11px] text-slate-400 flex-shrink-0">{timeAgo(conv.last_message_at)}</span>
                  </div>
                  <p className={`text-xs truncate ${conv.unread_count > 0 ? 'text-slate-700 dark:text-slate-300 font-medium' : 'text-slate-400 dark:text-slate-500'}`}>
                    {conv.last_message_content
                      ? `${conv.last_message_is_mine ? 'Tu: ' : ''}${conv.last_message_content}`
                      : 'Conversație nouă'}
                  </p>
                </div>

                {/* Unread badge */}
                {conv.unread_count > 0 && (
                  <span className="min-w-[20px] h-5 flex items-center justify-center bg-blue-500 text-white text-[10px] font-bold rounded-full px-1.5 flex-shrink-0">
                    {conv.unread_count > 9 ? '9+' : conv.unread_count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
