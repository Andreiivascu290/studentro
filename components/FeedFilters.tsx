'use client'

import { createClient } from '@/lib/supabase/client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'

const TYPES = [
  { value: '', label: 'Toate' },
  { value: 'material', label: 'Materiale' },
  { value: 'tutoring', label: 'Meditații' },
  { value: 'study_group', label: 'Grupuri' },
  { value: 'project', label: 'Proiecte' },
]

const PRICE_OPTIONS = [
  { value: '', label: 'Orice preț' },
  { value: 'free', label: 'Gratuit' },
  { value: '50', label: 'Sub 50 RON' },
  { value: '100', label: 'Sub 100 RON' },
]

type Option = { id: string; name: string }
type Institution = { id: string; name: string; city: string }

export default function FeedFilters({
  institutions,
  resultCount,
}: {
  institutions: Institution[]
  resultCount?: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const supabase = createClient()

  const q = searchParams.get('q') ?? ''
  const type = searchParams.get('type') ?? ''
  const price = searchParams.get('price') ?? ''
  const institutionId = searchParams.get('institution_id') ?? ''
  const facultyId = searchParams.get('faculty_id') ?? ''
  const specializationId = searchParams.get('specialization_id') ?? ''

  const hasFilters = !!(q || type || price || institutionId || facultyId || specializationId)

  const [faculties, setFaculties] = useState<Option[]>([])
  const [specializations, setSpecializations] = useState<Option[]>([])

  useEffect(() => {
    if (!institutionId) { setFaculties([]); setSpecializations([]); return }
    supabase
      .from('faculties')
      .select('id, name')
      .eq('institution_id', institutionId)
      .order('name')
      .then(({ data }) => setFaculties(data ?? []))
  }, [institutionId])

  useEffect(() => {
    if (!facultyId) { setSpecializations([]); return }
    supabase
      .from('specializations')
      .select('id, name')
      .eq('faculty_id', facultyId)
      .order('name')
      .then(({ data }) => setSpecializations(data ?? []))
  }, [facultyId])

  function push(overrides: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(overrides)) {
      if (v) params.set(k, v)
      else params.delete(k)
    }
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  function handleSearch(value: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => push({ q: value }), 350)
  }

  function handleInstitution(id: string) {
    push({ institution_id: id, faculty_id: '', specialization_id: '' })
  }

  function handleFaculty(id: string) {
    push({ faculty_id: id, specialization_id: '' })
  }

  function clearAll() {
    startTransition(() => router.push(pathname))
  }

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  return (
    <div className={`space-y-3 mb-8 transition-opacity duration-150 ${isPending ? 'opacity-60 pointer-events-none' : ''}`}>

      {/* Search bar */}
      <div className="relative">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor"
          className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          type="text"
          placeholder="Caută anunțuri..."
          defaultValue={q}
          key={q}
          onChange={e => handleSearch(e.target.value)}
          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all shadow-sm"
        />
        {q && (
          <button onClick={() => push({ q: '' })}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Tip + Preț chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {TYPES.map(t => (
          <button key={t.value} onClick={() => push({ type: t.value })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              type === t.value
                ? 'bg-blue-500 border-blue-500 text-white shadow-sm shadow-blue-200'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-300 hover:text-blue-600 dark:hover:border-blue-600 dark:hover:text-blue-400'
            }`}>
            {t.label}
          </button>
        ))}

        <span className="w-px h-4 bg-slate-200 mx-1" />

        {PRICE_OPTIONS.map(p => (
          <button key={p.value} onClick={() => push({ price: p.value })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              price === p.value
                ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-300 hover:text-emerald-600 dark:hover:border-emerald-700 dark:hover:text-emerald-400'
            }`}>
            {p.label}
          </button>
        ))}

        {hasFilters && (
          <button onClick={clearAll}
            className="ml-auto text-xs text-slate-400 hover:text-slate-600 underline underline-offset-2 transition-colors">
            Resetează filtrele
          </button>
        )}
      </div>

      {/* Universitate → Facultate → Specializare */}
      <div className="flex gap-3 flex-wrap">
        {/* Universitate */}
        <div className="relative min-w-[220px] flex-1">
          <select
            value={institutionId}
            onChange={e => handleInstitution(e.target.value)}
            className="w-full appearance-none pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all shadow-sm cursor-pointer"
          >
            <option value="">Toate universitățile</option>
            {institutions.map(i => (
              <option key={i.id} value={i.id}>{i.name} · {i.city}</option>
            ))}
          </select>
          <ChevronDown />
        </div>

        {/* Facultate — apare doar când e selectată o universitate */}
        {(institutionId || faculties.length > 0) && (
          <div className="relative min-w-[220px] flex-1">
            <select
              value={facultyId}
              onChange={e => handleFaculty(e.target.value)}
              disabled={!institutionId || faculties.length === 0}
              className="w-full appearance-none pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Toate facultățile</option>
              {faculties.map(f => (
                <option key={f.id} value={f.id}>{f.name.replace('Facultatea de ', '').replace('Facultatea ', '')}</option>
              ))}
            </select>
            <ChevronDown />
          </div>
        )}

        {/* Specializare — apare doar când e selectată o facultate */}
        {(facultyId || specializations.length > 0) && (
          <div className="relative min-w-[200px] flex-1">
            <select
              value={specializationId}
              onChange={e => push({ specialization_id: e.target.value })}
              disabled={!facultyId || specializations.length === 0}
              className="w-full appearance-none pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Toate specializările</option>
              {specializations.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <ChevronDown />
          </div>
        )}
      </div>

      {/* Rezultate */}
      {hasFilters && resultCount !== undefined && (
        <p className="text-sm text-slate-500">
          {resultCount === 0
            ? 'Niciun anunț găsit'
            : `${resultCount} anunț${resultCount !== 1 ? 'uri' : ''} găsit${resultCount !== 1 ? 'e' : ''}`}
        </p>
      )}
    </div>
  )
}

function ChevronDown() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}
