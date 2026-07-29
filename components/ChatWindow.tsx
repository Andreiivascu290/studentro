'use client'

import { notifyNewMessage } from '@/app/actions/notify'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useRef, useState } from 'react'

type Message = {
  id: string
  content: string
  sender_id: string
  created_at: string
}

type OtherUser = {
  id: string
  full_name: string
  avatar_url: string | null
}

function timeLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const time = d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })
  if (d.toDateString() === today.toDateString()) return time
  if (d.toDateString() === yesterday.toDateString()) return `Ieri ${time}`
  return d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' }) + ` ${time}`
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
}

export default function ChatWindow({
  conversationId,
  initialMessages,
  currentUserId,
  otherUser,
}: {
  conversationId: string
  initialMessages: Message[]
  currentUserId: string
  otherUser: OtherUser | null
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  // Scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: messages.length <= initialMessages.length ? 'instant' : 'smooth' } as any)
  }, [messages])

  // Mark as read + realtime subscription
  useEffect(() => {
    supabase
      .from('conversation_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('user_id', currentUserId)
      .then(() => {})

    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const msg = payload.new as Message
          setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg])
          // Mark as read when we receive a message from the other person
          if (msg.sender_id !== currentUserId) {
            supabase
              .from('conversation_participants')
              .update({ last_read_at: new Date().toISOString() })
              .eq('conversation_id', conversationId)
              .eq('user_id', currentUserId)
              .then(() => {})
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [conversationId, currentUserId])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const content = input.trim()
    if (!content || sending) return
    setSending(true)
    setInput('')

    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: currentUserId,
      content,
    })
    setSending(false)
    if (error) {
      setInput(content)
    } else {
      notifyNewMessage(conversationId)
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden min-h-0">
      {/* Messages list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-sm text-slate-300 dark:text-slate-600 select-none">
            Niciun mesaj. Spune ceva!
          </div>
        )}

        {messages.map(msg => {
          const isMine = msg.sender_id === currentUserId
          return (
            <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
              {!isMine && (
                <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 ring-1 ring-slate-100 mb-4">
                  {otherUser?.avatar_url ? (
                    <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                      <span className="text-white text-[9px] font-bold">
                        {otherUser ? getInitials(otherUser.full_name) : '?'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className={`flex flex-col max-w-[72%] ${isMine ? 'items-end' : 'items-start'}`}>
                <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${
                  isMine
                    ? 'bg-blue-500 text-white rounded-br-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                }`}>
                  {msg.content}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-0.5">
                  {timeLabel(msg.created_at)}
                </span>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800"
      >
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Scrie un mesaj..."
          maxLength={2000}
          disabled={sending}
          className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400/50 disabled:opacity-60 transition"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Trimite"
          className="w-10 h-10 rounded-xl bg-blue-500 hover:bg-blue-400 active:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors flex-shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-white">
            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
          </svg>
        </button>
      </form>
    </div>
  )
}
