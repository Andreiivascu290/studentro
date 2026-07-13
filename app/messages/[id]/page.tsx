import type { Metadata } from 'next'
import ChatWindow from '@/components/ChatWindow'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

export const metadata: Metadata = { title: 'Conversație' }

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Verify the current user is a participant
  const { data: myParticipant } = await supabase
    .from('conversation_participants')
    .select('last_read_at')
    .eq('conversation_id', id)
    .eq('user_id', user.id)
    .single()

  if (!myParticipant) notFound()

  // Fetch other participant's profile
  const { data: otherRow } = await supabase
    .from('conversation_participants')
    .select('profiles(id, full_name, avatar_url)')
    .eq('conversation_id', id)
    .neq('user_id', user.id)
    .single()

  const otherUser = (otherRow as any)?.profiles as {
    id: string
    full_name: string
    avatar_url: string | null
  } | null

  // Fetch messages
  const { data: messages } = await supabase
    .from('messages')
    .select('id, content, sender_id, created_at')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true })
    .limit(100)

  // Listing context (optional)
  const { data: conv } = await supabase
    .from('conversations')
    .select('listing_id, listings(id, title)')
    .eq('id', id)
    .single()

  const listing = (conv as any)?.listings as { id: string; title: string } | null

  return (
    <>
      <Navbar />
      <div
        className="max-w-2xl mx-auto px-4 py-6 flex flex-col"
        style={{ height: 'calc(100dvh - 56px)' }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 flex-shrink-0">
          <Link
            href="/messages"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-slate-100">
              {otherUser?.avatar_url ? (
                <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">
                    {otherUser?.full_name?.split(' ').slice(0, 2).map((n: string) => n[0]).join('').toUpperCase() ?? '?'}
                  </span>
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800 leading-tight">{otherUser?.full_name ?? 'Utilizator'}</p>
              {listing && (
                <Link
                  href={`/listing/${listing.id}`}
                  className="text-xs text-blue-500 hover:text-blue-600 truncate max-w-[220px] block leading-tight"
                >
                  {listing.title}
                </Link>
              )}
            </div>
          </div>
        </div>

        <ChatWindow
          conversationId={id}
          initialMessages={messages ?? []}
          currentUserId={user.id}
          otherUser={otherUser}
        />
      </div>
    </>
  )
}
