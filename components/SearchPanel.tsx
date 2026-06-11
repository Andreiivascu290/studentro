'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CITIES, getFacultiesForCity } from '@/lib/ro-universities'

export default function SearchPanel() {
  const router = useRouter()
  const [city, setCity] = useState('')
  const [faculty, setFaculty] = useState('')

  const faculties = city ? getFacultiesForCity(city) : []

  function handleCityChange(value: string) {
    setCity(value)
    setFaculty('')
  }

  function handleSearch() {
    const params = new URLSearchParams()
    if (city) params.set('city', city)
    if (faculty) params.set('faculty', faculty)
    router.push(`/auth/register${params.toString() ? '?' + params.toString() : ''}`)
  }

  return (
    <div className="w-full max-w-xl bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl p-4 space-y-3 shadow-2xl">
      <p className="text-white/70 text-sm font-medium text-center">Găsește resurse pentru universitatea ta</p>

      <div className="flex flex-col sm:flex-row gap-2.5">
        {/* City */}
        <div className="relative flex-1">
          <select
            value={city}
            onChange={e => handleCityChange(e.target.value)}
            className="w-full appearance-none bg-white/10 border border-white/20 text-white rounded-xl px-4 py-2.5 pr-9 text-sm placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-white/30 transition-all cursor-pointer"
          >
            <option value="" className="text-slate-800">Alege orașul</option>
            {CITIES.map(c => (
              <option key={c} value={c} className="text-slate-800">{c}</option>
            ))}
          </select>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>

        {/* Faculty */}
        <div className="relative flex-1">
          <select
            value={faculty}
            onChange={e => setFaculty(e.target.value)}
            disabled={!city}
            className="w-full appearance-none bg-white/10 border border-white/20 text-white rounded-xl px-4 py-2.5 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-white/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <option value="" className="text-slate-800">
              {city ? 'Alege facultatea' : 'Selectează mai întâi orașul'}
            </option>
            {faculties.map((f, i) => (
              <option key={i} value={f.name} className="text-slate-800">{f.name}</option>
            ))}
          </select>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>
      </div>

      <button
        onClick={handleSearch}
        className="w-full py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm transition-colors shadow-lg shadow-blue-500/30"
      >
        Caută anunțuri
      </button>
    </div>
  )
}
