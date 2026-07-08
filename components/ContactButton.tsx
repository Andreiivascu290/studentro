'use client'

import { findOrCreateConversation } from '@/app/actions/messages'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export default function ContactButton({
  authorId,
  listingId,
  isLoggedIn,
}: {
  authorId: string
  listingId?: string
  isLoggedIn: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handle() {
    if (!isLoggedIn) {
      router.push('/auth/login')
      return
    }
    startTransition(async () => {
      const convId = await findOrCreateConversation(authorId, listingId ?? undefined)
      router.push(`/messages/${convId}`)
    })
  }

  return (
    <button
      onClick={handle}
      disabled={pending}
      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
    >
      {pending ? (
        <svg className="animate-spin w-4 h-4 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
        </svg>
      )}
      {pending ? 'Se deschide...' : 'Contactează autorul'}
    </button>
  )
}
