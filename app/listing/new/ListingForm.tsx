'use client'

import { createListing } from '@/app/actions/listing'
import { isRedirectError } from '@/lib/redirect-error'
import TimeslotPicker, { type SlotInput } from '@/components/TimeslotPicker'
import { useState } from 'react'

type ListingType = 'material' | 'tutoring' | 'study_group' | 'project'
type Specialization = { id: string; name: string; level: string }
type Faculty = { id: string; name: string; specializations: Specialization[] }

const TYPES = [
  { value: 'material' as ListingType, label: 'Material', description: 'Notițe, cursuri, rezolvări, cărți' },
  { value: 'tutoring' as ListingType, label: 'Meditații', description: 'Oferi sau cauți meditații la o materie' },
  { value: 'study_group' as ListingType, label: 'Grup de studiu', description: 'Cauți colegi cu care să înveți' },
  { value: 'project' as ListingType, label: 'Proiect', description: 'Ai nevoie de oameni pentru un proiect' },
]

const LEVEL_LABELS: Record<string, string> = {
  bachelor: 'Licență',
  master: 'Master',
  phd: 'Doctorat',
}

type Props = {
  facultyId: string | null
  institutionId: string | null
  faculties: Faculty[]
}

const shortName = (name: string) => name.replace('Facultatea de ', '').replace('Facultatea ', '')

export default function ListingForm({ facultyId, institutionId, faculties }: Props) {
  const [type, setType] = useState<ListingType | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isFree, setIsFree] = useState(true)
  const [price, setPrice] = useState('')

  const [targetAll, setTargetAll] = useState(true)
  const [selectedFaculties, setSelectedFaculties] = useState<Set<string>>(new Set())
  const [facultySearch, setFacultySearch] = useState('')

  const [targetAllSpecializations, setTargetAllSpecializations] = useState(true)
  const [selectedSpecializations, setSelectedSpecializations] = useState<Set<string>>(new Set())
  const [specializationSearch, setSpecializationSearch] = useState('')

  const [timeslots, setTimeslots] = useState<SlotInput[]>([])

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const needsTimeslots = type === 'tutoring' || type === 'study_group'

  const visibleSpecializations = faculties
    .filter(f => selectedFaculties.has(f.id))
    .flatMap(f => f.specializations)

  const filteredSpecializations = visibleSpecializations.filter(s =>
    s.name.toLowerCase().includes(specializationSearch.toLowerCase())
  )

  const specsUnlocked = !targetAll && selectedFaculties.size > 0

  function toggleFaculty(id: string) {
    setSelectedFaculties(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
        const specs = faculties.find(f => f.id === id)?.specializations ?? []
        setSelectedSpecializations(prev2 => {
          const next2 = new Set(prev2)
          specs.forEach(s => next2.delete(s.id))
          return next2
        })
      } else {
        next.add(id)
      }
      return next
    })
  }

  function toggleSpecialization(id: string) {
    setSelectedSpecializations(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!type) { setError('Selectează tipul anunțului.'); return }
    if (!title.trim()) { setError('Adaugă un titlu.'); return }
    if (!description.trim()) { setError('Adaugă o descriere.'); return }
    if (!targetAll && selectedFaculties.size === 0) {
      setError('Selectează cel puțin o facultate sau alege "Toate".')
      return
    }
    if (specsUnlocked && !targetAllSpecializations && selectedSpecializations.size === 0) {
      setError('Selectează cel puțin o specializare sau alege "Toate specializările".')
      return
    }

    setError('')
    setLoading(true)

    try {
      await createListing({
        title: title.trim(),
        description: description.trim(),
        type,
        price: isFree ? null : (parseFloat(price) || null),
        faculty_id: facultyId,
        institution_id: institutionId,
        targetAll,
        facultyIds: Array.from(selectedFaculties),
        targetAllSpecializations: !specsUnlocked || targetAllSpecializations,
        specializationIds: Array.from(selectedSpecializations),
        timeslots: needsTimeslots ? timeslots.map(s => ({
          starts_at: new Date(`${s.date}T${s.startTime}:00`).toISOString(),
          ends_at: new Date(`${s.date}T${s.endTime}:00`).toISOString(),
          max_participants: s.maxParticipants,
        })) : undefined,
      })
    } catch (err) {
      if (isRedirectError(err)) throw err
      setError('A apărut o eroare la salvarea anunțului. Verifică în profil dacă a fost creat înainte să încerci din nou.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Tip anunț */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <label className="block text-sm font-medium text-gray-700 mb-3">Tip anunț</label>
        <div className="grid grid-cols-2 gap-3">
          {TYPES.map(t => (
            <button key={t.value} type="button" onClick={() => setType(t.value)}
              className={`text-left p-3 rounded-xl border-2 transition-colors ${
                type === t.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
              }`}>
              <div className="font-medium text-sm text-gray-900">{t.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">{t.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Titlu + descriere + preț */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Titlu</label>
          <input type="text" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="ex: Notițe Analiză Matematică anul 1" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descriere</label>
          <textarea required rows={4} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Descrie ce oferi sau ce cauți..." />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Preț</label>
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => setIsFree(true)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${isFree ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'}`}>
              Gratuit
            </button>
            <button type="button" onClick={() => setIsFree(false)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${!isFree ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'}`}>
              Cu plată
            </button>
          </div>
          {!isFree && (
            <div className="flex items-center gap-2">
              <input type="number" min="1" step="0.5" value={price} onChange={e => setPrice(e.target.value)}
                className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0" />
              <span className="text-sm text-gray-500">RON</span>
            </div>
          )}
        </div>
      </div>

      {/* Facultăți */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <label className="block text-sm font-medium text-gray-700 mb-1">Vizibil pentru</label>
        <p className="text-xs text-gray-400 mb-4">Alege ce facultăți pot vedea anunțul.</p>

        <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer mb-3 transition-colors ${targetAll ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
          <input type="checkbox" checked={targetAll} onChange={e => {
            setTargetAll(e.target.checked)
            if (e.target.checked) {
              setSelectedFaculties(new Set())
              setSelectedSpecializations(new Set())
              setTargetAllSpecializations(true)
            }
          }} className="w-4 h-4 accent-blue-600" />
          <div>
            <div className="text-sm font-medium text-gray-900">Toate facultățile</div>
            <div className="text-xs text-gray-500">Anunțul apare în feed-ul tuturor</div>
          </div>
        </label>

        {!targetAll && (
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Caută facultate..."
              value={facultySearch}
              onChange={e => setFacultySearch(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-1"
            />
            {faculties.filter(f => shortName(f.name).toLowerCase().includes(facultySearch.toLowerCase())).map(f => (
              <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${selectedFaculties.has(f.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="checkbox" checked={selectedFaculties.has(f.id)} onChange={() => toggleFaculty(f.id)}
                  className="w-4 h-4 accent-blue-600 flex-shrink-0" />
                <span className="text-sm text-gray-700">{shortName(f.name)}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Specializări */}
      {!targetAll && (
        <div className={`bg-white rounded-2xl border p-5 transition-all ${specsUnlocked ? 'border-gray-200' : 'border-gray-100'}`}>
          <label className={`block text-sm font-medium mb-1 ${specsUnlocked ? 'text-gray-700' : 'text-gray-400'}`}>
            Specializare
          </label>
          <p className={`text-xs mb-4 ${specsUnlocked ? 'text-gray-400' : 'text-gray-300'}`}>
            {specsUnlocked
              ? 'Restrânge vizibilitatea la specializări specifice din facultățile selectate.'
              : 'Selectează mai întâi cel puțin o facultate pentru a alege specializarea.'}
          </p>

          {!specsUnlocked ? (
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl border border-dashed border-gray-200 cursor-not-allowed">
              <span className="text-xs text-gray-300">Deblocat după alegerea facultății</span>
            </div>
          ) : (
            <>
              <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer mb-3 transition-colors ${targetAllSpecializations ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
                <input type="checkbox" checked={targetAllSpecializations}
                  onChange={e => {
                    setTargetAllSpecializations(e.target.checked)
                    if (e.target.checked) setSelectedSpecializations(new Set())
                  }}
                  className="w-4 h-4 accent-blue-600" />
                <div>
                  <div className="text-sm font-medium text-gray-900">Toate specializările</div>
                  <div className="text-xs text-gray-500">Din facultățile selectate mai sus</div>
                </div>
              </label>

              {!targetAllSpecializations && (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Caută specializare..."
                    value={specializationSearch}
                    onChange={e => setSpecializationSearch(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-1"
                  />
                  {filteredSpecializations.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">Nicio specializare găsită</p>
                  ) : (
                    filteredSpecializations.map(s => (
                      <label key={s.id} className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${selectedSpecializations.has(s.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                        <div className="flex items-center gap-3">
                          <input type="checkbox" checked={selectedSpecializations.has(s.id)} onChange={() => toggleSpecialization(s.id)}
                            className="w-4 h-4 accent-blue-600 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{s.name}</span>
                        </div>
                        <span className="text-xs text-gray-400 flex-shrink-0">{LEVEL_LABELS[s.level] ?? s.level}</span>
                      </label>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Intervale orare — doar pentru meditații și grupuri de studiu */}
      {needsTimeslots && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Intervale orare disponibile
          </label>
          <p className="text-xs text-gray-400 mb-4">
            {type === 'tutoring'
              ? 'Adaugă intervalele în care ești disponibil. Fiecare interval poate fi rezervat de un singur student.'
              : 'Adaugă sesiunile grupului. Setează numărul maxim de participanți per sesiune.'}
          </p>
          <TimeslotPicker
            slots={timeslots}
            onChange={setTimeslots}
            isStudyGroup={type === 'study_group'}
          />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors">
        {loading ? 'Se publică...' : 'Publică anunț'}
      </button>
    </form>
  )
}
