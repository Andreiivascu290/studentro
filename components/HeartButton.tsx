'use client'

import { useState, useTransition } from 'react'
import { toggleFavorite } from '@/app/actions/favorites'

export default function HeartButton({ listingId, isFavorited }: {
  listingId: string
  isFavorited: boolean
}) {
  const [favorited, setFavorited] = useState(isFavorited)
  const [isPending, startTransition] = useTransition()

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setFavorited(v => !v)
    startTransition(async () => {
      try {
        await toggleFavorite(listingId)
      } catch {
        // The change was not saved: undo the optimistic toggle.
        setFavorited(v => !v)
      }
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      aria-label={favorited ? 'Elimină din favorite' : 'Adaugă la favorite'}
      className="absolute top-3 right-3 z-[1] p-1.5 rounded-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm hover:scale-110 active:scale-95 transition-all shadow-sm"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        strokeWidth={1.8}
        className={`w-4 h-4 transition-colors ${
          favorited ? 'fill-red-500 stroke-red-500' : 'fill-none stroke-slate-400 hover:stroke-red-400'
        }`}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
    </button>
  )
}
