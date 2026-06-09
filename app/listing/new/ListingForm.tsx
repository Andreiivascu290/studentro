'use client'

import { createListing } from '@/app/actions/listing'
import { useState } from 'react'

type ListingType = 'material' | 'tutoring' | 'study_group' | 'project'

const TYPES = [
  { value: 'material' as ListingType, label: 'Material', description: 'Notițe, cursuri, rezolvări, cărți' },
  { value: 'tutoring' as ListingType, label: 'Meditații', description: 'Oferi sau cauți meditații la o materie' },
  { value: 'study_group' as ListingType, label: 'Grup de studiu', description: 'Cauți colegi cu care să înveți' },
  { value: 'project' as ListingType, label: 'Proiect', description: 'Ai nevoie de oameni pentru un proiect' },
]

type Props = {
  facultyId: string | null
  institutionId: string | null
}

export default function ListingForm({ facultyId, institutionId }: Props) {
  const [type, setType] = useState<ListingType | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isFree, setIsFree] = useState(true)
  const [price, setPrice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!type) { setError('Selectează tipul anunțului.'); return }
    if (!title.trim()) { setError('Adaugă un titlu.'); return }
    if (!description.trim()) { setError('Adaugă o descriere.'); return }

    setError('')
    setLoading(true)

    await createListing({
      title: title.trim(),
      description: description.trim(),
      type,
      price: isFree ? null : (parseFloat(price) || null),
      faculty_id: facultyId,
      institution_id: institutionId,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Tip anunț</label>
        <div className="grid grid-cols-2 gap-3">
          {TYPES.map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => setType(t.value)}
              className={`text-left p-3 rounded-xl border-2 transition-colors ${
                type === t.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-sm text-gray-900">{t.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">{t.description}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Titlu</label>
        <input
          type="text"
          required
          maxLength={120}
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Notițe Analiză Matematică anul 1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Descriere</label>
        <textarea
          required
          rows={4}
          maxLength={1000}
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Descrie ce oferi sau ce cauți..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Preț</label>
        <div className="flex gap-3 mb-3">
          <button
            type="button"
            onClick={() => setIsFree(true)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              isFree ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            Gratuit
          </button>
          <button
            type="button"
            onClick={() => setIsFree(false)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              !isFree ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'
            }`}
          >
            Cu plată
          </button>
        </div>
        {!isFree && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              step="0.5"
              value={price}
              onChange={e => setPrice(e.target.value)}
              className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0"
            />
            <span className="text-sm text-gray-500">RON</span>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
      >
        {loading ? 'Se publică...' : 'Publică anunț'}
      </button>
    </form>
  )
}
