'use client'

import Link from 'next/link'
import { useState } from 'react'
import ListingCard from './ListingCard'
import HeartButton from './HeartButton'

type Listing = {
  id: string
  title: string
  type: 'material' | 'tutoring' | 'study_group' | 'project'
  description: string | null
  price: number | null
  author: { full_name: string }
  author_id?: string
  faculty: { name: string } | null
  created_at: string
}

const INITIAL_VISIBLE = 3

export default function FeedSection({
  id,
  title,
  listings,
  badgeClass,
  favoriteIds,
  href,
}: {
  id: string
  title: string
  listings: Listing[]
  badgeClass: string
  favoriteIds: string[]
  href?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const favSet = new Set(favoriteIds)
  const visible = expanded ? listings : listings.slice(0, INITIAL_VISIBLE)

  return (
    <section id={id} className="scroll-mt-24">
      <div className="flex items-center gap-2.5 mb-4">
        {href ? (
          <Link href={href} className="text-lg font-bold text-slate-800 hover:text-blue-600 transition-colors">
            {title}
          </Link>
        ) : (
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
        )}
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badgeClass}`}>
          {listings.length}
        </span>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500">
          <p className="text-sm">Niciun anunț în această categorie momentan</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map(listing => (
              <div key={listing.id} className="relative">
                <ListingCard {...listing} />
                <HeartButton listingId={listing.id} isFavorited={favSet.has(listing.id)} />
              </div>
            ))}
          </div>

          {listings.length > INITIAL_VISIBLE && (
            <button
              onClick={() => setExpanded(v => !v)}
              className="mt-4 text-sm text-blue-500 hover:text-blue-400 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors"
            >
              {expanded ? '↑ Restrânge' : `↓ Vezi toate (${listings.length})`}
            </button>
          )}
        </>
      )}
    </section>
  )
}
