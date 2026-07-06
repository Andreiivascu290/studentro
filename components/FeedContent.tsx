'use client'

import { useMemo, useState } from 'react'
import { CITIES, getFacultiesForCity } from '@/lib/ro-universities'
import FeedSection from './FeedSection'

const TYPE_SECTIONS = [
  { value: 'material',    label: 'Materiale',        id: 'materiale', badgeClass: 'bg-blue-100 text-blue-700',     dotClass: 'bg-blue-500',   href: '/feed/materiale' },
  { value: 'tutoring',    label: 'Meditații',         id: 'meditatii', badgeClass: 'bg-green-100 text-green-700',   dotClass: 'bg-green-500',  href: '/feed/meditatii' },
  { value: 'study_group', label: 'Grupuri de studiu', id: 'grupuri',   badgeClass: 'bg-purple-100 text-purple-700', dotClass: 'bg-purple-500', href: '/feed/grupuri' },
  { value: 'project',     label: 'Proiecte',          id: 'proiecte',  badgeClass: 'bg-orange-100 text-orange-700', dotClass: 'bg-orange-500', href: '/feed/proiecte' },
]

type Listing = {
  id: string
  title: string
  type: 'material' | 'tutoring' | 'study_group' | 'project'
  description: string | null
  price: number | null
  author: { full_name: string }
  faculty: { name: string } | null
  created_at: string
}

export default function FeedContent({
  listings,
  favoriteIds,
}: {
  listings: Listing[]
  favoriteIds: string[]
}) {
  const [city, setCity] = useState('')
  const [faculty, setFaculty] = useState('')

  const faculties = city ? getFacultiesForCity(city) : []

  function handleCityChange(v: string) {
    setCity(v)
    setFaculty('')
  }

  const cityFacultyNames = useMemo(
    () => city ? new Set(getFacultiesForCity(city).map(f => f.name)) : null,
    [city]
  )

  const filtered = useMemo(() => {
    if (!city && !faculty) return listings
    return listings.filter(l => {
      const lFaculty = l.faculty?.name ?? ''
      if (faculty) return lFaculty === faculty
      if (city) return cityFacultyNames!.has(lFaculty)
      return true
    })
  }, [listings, city, faculty, cityFacultyNames])

  const grouped = Object.fromEntries(
    TYPE_SECTIONS.map(s => [s.value, filtered.filter(l => l.type === s.value)])
  )

  const isFiltered = !!(city || faculty)

  return (
    <>
      {/* Bara de filtrare */}
      <div className="flex flex-wrap items-center gap-2 mb-6 bg-white/80 backdrop-blur-sm border border-slate-100 rounded-xl px-3 py-2.5 shadow-sm">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-slate-400 flex-shrink-0">
          <path fillRule="evenodd" d="M2.628 1.601C5.028 1.206 7.49 1 10 1s4.973.206 7.372.601a.75.75 0 01.628.74v2.288a2.25 2.25 0 01-.659 1.59l-4.682 4.683a2.25 2.25 0 00-.659 1.59v3.037c0 .684-.31 1.33-.844 1.757l-1.937 1.55A.75.75 0 018 18.25v-5.757a2.25 2.25 0 00-.659-1.591L2.659 6.22A2.25 2.25 0 012 4.629V2.34a.75.75 0 01.628-.74z" clipRule="evenodd" />
        </svg>
        <span className="text-xs font-medium text-slate-400">Filtrează:</span>

        {/* Oras */}
        <div className="relative">
          <select
            value={city}
            onChange={e => handleCityChange(e.target.value)}
            className="appearance-none bg-white border border-slate-200 text-slate-700 rounded-lg pl-3 pr-7 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/40 focus:border-blue-300 hover:border-slate-300 transition-all cursor-pointer"
          >
            <option value="">Toate orașele</option>
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>

        {/* Facultate */}
        <div className="relative">
          <select
            value={faculty}
            onChange={e => setFaculty(e.target.value)}
            disabled={!city}
            className="appearance-none bg-white border border-slate-200 text-slate-700 rounded-lg pl-3 pr-7 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/40 focus:border-blue-300 hover:border-slate-300 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed max-w-xs truncate"
          >
            <option value="">{city ? 'Toate facultățile' : 'Alege orașul mai întâi'}</option>
            {faculties.map((f, i) => <option key={i} value={f.name}>{f.name}</option>)}
          </select>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>

        {isFiltered && (
          <>
            <button
              onClick={() => { setCity(''); setFaculty('') }}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
              Șterge filtrul
            </button>
            <span className="ml-auto text-xs text-slate-400 font-medium">
              {filtered.length} {filtered.length === 1 ? 'anunț' : 'anunțuri'}
            </span>
          </>
        )}
      </div>

      {/* Navigatie sectiuni */}
      <div className="flex gap-3 mb-10 overflow-x-auto pb-1">
        {TYPE_SECTIONS.map(s => (
          <a
            key={s.value}
            href={`#${s.id}`}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap bg-white/90 border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/60 hover:shadow-sm transition-all"
          >
            <span className={`w-2 h-2 rounded-full ${s.dotClass}`} />
            {s.label}
            <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${s.badgeClass}`}>
              {grouped[s.value].length}
            </span>
          </a>
        ))}
      </div>

      {/* Sectiuni */}
      <div className="space-y-12">
        {TYPE_SECTIONS.map(s => (
          <FeedSection
            key={s.value}
            id={s.id}
            title={s.label}
            listings={grouped[s.value] as any}
            badgeClass={s.badgeClass}
            favoriteIds={favoriteIds}
            href={s.href}
          />
        ))}
      </div>
    </>
  )
}
