'use client'

import { createListing } from '@/app/actions/listing'
import { useState } from 'react'

type ListingType = 'material' | 'tutoring' | 'study_group' | 'project'
type Faculty = { id: string; name: string }

const TYPES = [
  { value: 'material' as ListingType, label: 'Material', description: 'Notițe, cursuri, rezolvări, cărți' },
  { value: 'tutoring' as ListingType, label: 'Meditații', description: 'Oferi sau cauți meditații la o materie' },
  { value: 'study_group' as ListingType, label: 'Grup de studiu', description: 'Cauți colegi cu care să înveți' },
  { value: 'project' as ListingType, label: 'Proiect', description: 'Ai nevoie de oameni pentru un proiect' },
]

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
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function toggleFaculty(id: string) {
    setSelectedFaculties(prev => {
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

    setError('')
    setLoading(true)

    await createListing({
      title: title.trim(),
      description: description.trim(),
      type,
      price: isFree ? null : (parseFloat(price) || null),
      faculty_id: facultyId,
      institution_id: institutionId,
      targetAll,
      facultyIds: Array.from(selectedFaculties),
    })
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

      {/* Faculty targeting */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <label className="block text-sm font-medium text-gray-700 mb-1">Vizibil pentru</label>
        <p className="text-xs text-gray-400 mb-4">Alege ce facultăți pot vedea anunțul.</p>

        <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer mb-3 transition-colors ${targetAll ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
          <input type="checkbox" checked={targetAll} onChange={e => { setTargetAll(e.target.checked); if (e.target.checked) setSelectedFaculties(new Set()) }}
            className="w-4 h-4 accent-blue-600" />
          <div>
            <div className="text-sm font-medium text-gray-900">Toate facultățile</div>
            <div className="text-xs text-gray-500">Anunțul apare în feed-ul tuturor</div>
          </div>
        </label>

        {!targetAll && (
          <div className="space-y-2">
            {faculties.map(f => (
              <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${selectedFaculties.has(f.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="checkbox" checked={selectedFaculties.has(f.id)} onChange={() => toggleFaculty(f.id)}
                  className="w-4 h-4 accent-blue-600 flex-shrink-0" />
                <span className="text-sm text-gray-700">{shortName(f.name)}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors">
        {loading ? 'Se publică...' : 'Publică anunț'}
      </button>
    </form>
  )
}
