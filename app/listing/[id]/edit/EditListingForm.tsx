'use client'

import { deleteListing, updateListing } from '@/app/actions/listing'
import Link from 'next/link'
import { useState } from 'react'

type Faculty = { id: string; name: string }

type Props = {
  listing: {
    id: string
    title: string
    description: string | null
    price: number | null
  }
  faculties: Faculty[]
  currentFacultyIds: string[]
}

export default function EditListingForm({ listing, faculties, currentFacultyIds }: Props) {
  const [title, setTitle] = useState(listing.title)
  const [description, setDescription] = useState(listing.description ?? '')
  const [isFree, setIsFree] = useState(listing.price === null || listing.price === 0)
  const [price, setPrice] = useState(listing.price ? String(listing.price) : '')
  const [targetAll, setTargetAll] = useState(currentFacultyIds.length === 0)
  const [selectedFaculties, setSelectedFaculties] = useState<Set<string>>(new Set(currentFacultyIds))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function toggleFaculty(id: string) {
    setSelectedFaculties(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) { setError('Titlul nu poate fi gol.'); return }
    if (!description.trim()) { setError('Descrierea nu poate fi goală.'); return }
    if (!targetAll && selectedFaculties.size === 0) {
      setError('Selectează cel puțin o facultate sau alege "Toate".')
      return
    }
    setError('')
    setSaving(true)
    await updateListing(listing.id, {
      title: title.trim(),
      description: description.trim(),
      price: isFree ? null : (parseFloat(price) || null),
      targetAll,
      facultyIds: Array.from(selectedFaculties),
    })
  }

  async function handleDelete() {
    setDeleting(true)
    const result = await deleteListing(listing.id)
    if (result?.error) {
      setError(`Eroare la ștergere: ${result.error}`)
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  const shortName = (name: string) => name.replace('Facultatea de ', '').replace('Facultatea ', '')

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Titlu */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Titlu</label>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          />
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
                className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0" />
              <span className="text-sm text-gray-500">RON</span>
            </div>
          )}
        </div>
      </div>

      {/* Targeting facultăți */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <label className="block text-sm font-medium text-gray-700 mb-1">Vizibil pentru</label>
        <p className="text-xs text-gray-400 mb-4">
          Alege ce facultăți pot vedea anunțul. Dacă lași "Toate", e vizibil oricui.
        </p>

        {/* Toate */}
        <label className="flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer mb-3 transition-colors
          border-blue-600 bg-blue-50"
          style={!targetAll ? { borderColor: '#e5e7eb', backgroundColor: 'white' } : {}}>
          <input
            type="checkbox"
            checked={targetAll}
            onChange={e => {
              setTargetAll(e.target.checked)
              if (e.target.checked) setSelectedFaculties(new Set())
            }}
            className="w-4 h-4 accent-blue-600"
          />
          <div>
            <div className="text-sm font-medium text-gray-900">Toate facultățile</div>
            <div className="text-xs text-gray-500">Anunțul apare în feed-ul tuturor</div>
          </div>
        </label>

        {/* Facultăți individuale */}
        {!targetAll && (
          <div className="space-y-2 mt-2">
            {faculties.map(f => (
              <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors
                ${selectedFaculties.has(f.id) ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input
                  type="checkbox"
                  checked={selectedFaculties.has(f.id)}
                  onChange={() => toggleFaculty(f.id)}
                  className="w-4 h-4 accent-blue-600 flex-shrink-0"
                />
                <span className="text-sm text-gray-700">{shortName(f.name)}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <Link href={`/listing/${listing.id}`}
          className="flex-1 text-center py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          Anulează
        </Link>
        <button type="submit" disabled={saving}
          className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors">
          {saving ? 'Se salvează...' : 'Salvează'}
        </button>
      </div>

      {/* Ștergere anunț */}
      <div className="border-t border-gray-100 pt-5">
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)}
            className="text-sm text-red-500 hover:text-red-700 transition-colors">
            Șterge anunțul
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">Ești sigur?</span>
            <button type="button" onClick={handleDelete} disabled={deleting}
              className="text-sm font-medium text-red-600 hover:text-red-800">
              {deleting ? 'Se șterge...' : 'Da, șterge'}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)}
              className="text-sm text-gray-500 hover:text-gray-700">
              Anulează
            </button>
          </div>
        )}
      </div>

    </form>
  )
}
