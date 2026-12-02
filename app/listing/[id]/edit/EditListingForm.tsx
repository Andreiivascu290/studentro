'use client'

import { deleteListing, updateListing } from '@/app/actions/listing'
import { isRedirectError } from '@/lib/redirect-error'
import { addTimeslotsToListing, deleteTimeslot } from '@/app/actions/timeslots'
import TimeslotPicker, { type SlotInput } from '@/components/TimeslotPicker'
import Link from 'next/link'
import { useState, useTransition } from 'react'

type Specialization = { id: string; name: string; level: string }
type Faculty = { id: string; name: string; specializations: Specialization[] }

const LEVEL_LABELS: Record<string, string> = {
  bachelor: 'Licență',
  master: 'Master',
  phd: 'Doctorat',
}

type ExistingTimeslot = {
  id: string
  starts_at: string
  ends_at: string
  max_participants: number
  bookings_count: number
}

type Props = {
  listing: {
    id: string
    title: string
    description: string | null
    price: number | null
    type: string
  }
  faculties: Faculty[]
  currentFacultyIds: string[]
  currentSpecializationIds: string[]
  existingTimeslots: ExistingTimeslot[]
}

const shortName = (name: string) => name.replace('Facultatea de ', '').replace('Facultatea ', '')

const MONTHS_RO = ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec']
const WEEKDAYS = ['Dum','Lun','Mar','Mie','Joi','Vin','Sâm']

function fmtSlot(isoStr: string) {
  const d = new Date(isoStr)
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS_RO[d.getMonth()]} · ${d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })}`
}

export default function EditListingForm({ listing, faculties, currentFacultyIds, currentSpecializationIds, existingTimeslots }: Props) {
  const [title, setTitle] = useState(listing.title)
  const [description, setDescription] = useState(listing.description ?? '')
  const [isFree, setIsFree] = useState(listing.price === null || listing.price === 0)
  const [price, setPrice] = useState(listing.price ? String(listing.price) : '')

  const [targetAll, setTargetAll] = useState(currentFacultyIds.length === 0)
  const [selectedFaculties, setSelectedFaculties] = useState<Set<string>>(new Set(currentFacultyIds))
  const [facultySearch, setFacultySearch] = useState('')

  const [targetAllSpecializations, setTargetAllSpecializations] = useState(currentSpecializationIds.length === 0)
  const [selectedSpecializations, setSelectedSpecializations] = useState<Set<string>>(new Set(currentSpecializationIds))
  const [specializationSearch, setSpecializationSearch] = useState('')

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [savedTimeslots, setSavedTimeslots] = useState<ExistingTimeslot[]>(existingTimeslots)
  const [newSlots, setNewSlots] = useState<SlotInput[]>([])
  const [slotPending, startSlotTransition] = useTransition()
  const [slotError, setSlotError] = useState('')

  const needsTimeslots = listing.type === 'tutoring' || listing.type === 'study_group'

  async function handleAddSlots() {
    if (newSlots.length === 0) return
    setSlotError('')
    startSlotTransition(async () => {
      const result = await addTimeslotsToListing(listing.id, newSlots.map(s => ({
        starts_at: new Date(`${s.date}T${s.startTime}:00`).toISOString(),
        ends_at: new Date(`${s.date}T${s.endTime}:00`).toISOString(),
        max_participants: s.maxParticipants,
      })))
      if (result.error) { setSlotError('Eroare la salvarea intervalelor.'); return }
      setNewSlots([])
    })
  }

  async function handleDeleteSlot(slotId: string) {
    setSlotError('')
    startSlotTransition(async () => {
      const result = await deleteTimeslot(slotId)
      if (result.error === 'has_bookings') {
        setSlotError('Nu poți șterge un interval care are rezervări active.')
        return
      }
      if (result.error) { setSlotError('Eroare la ștergerea intervalului.'); return }
      setSavedTimeslots(prev => prev.filter(s => s.id !== slotId))
    })
  }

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
    if (!title.trim()) { setError('Titlul nu poate fi gol.'); return }
    if (!description.trim()) { setError('Descrierea nu poate fi goală.'); return }
    if (!targetAll && selectedFaculties.size === 0) {
      setError('Selectează cel puțin o facultate sau alege "Toate".')
      return
    }
    if (specsUnlocked && !targetAllSpecializations && selectedSpecializations.size === 0) {
      setError('Selectează cel puțin o specializare sau alege "Toate specializările".')
      return
    }
    setError('')
    setSaving(true)
    try {
      await updateListing(listing.id, {
        title: title.trim(),
        description: description.trim(),
        price: isFree ? null : (parseFloat(price) || null),
        targetAll,
        facultyIds: Array.from(selectedFaculties),
        targetAllSpecializations: !specsUnlocked || targetAllSpecializations,
        specializationIds: Array.from(selectedSpecializations),
      })
    } catch (err) {
      if (isRedirectError(err)) throw err
      setError('Modificările nu au putut fi salvate. Încearcă din nou.')
      setSaving(false)
    }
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Titlu + descriere + preț */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Titlu</label>
          <input type="text" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descriere</label>
          <textarea required rows={4} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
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
        <p className="text-xs text-gray-400 mb-4">Alege ce facultăți pot vedea anunțul. Dacă lași &quot;Toate&quot;, e vizibil oricui.</p>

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

      {/* Timeslot management */}
      {needsTimeslots && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <p className="text-sm font-medium text-gray-700">Intervale orare</p>

          {savedTimeslots.length > 0 && (
            <div className="space-y-2">
              {savedTimeslots.map(slot => (
                <div key={slot.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
                  <div>
                    <span className="text-sm font-medium text-slate-700">{fmtSlot(slot.starts_at)}</span>
                    <span className="text-sm text-slate-500 ml-2">– {new Date(slot.ends_at).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="text-xs text-slate-400 ml-2">{slot.bookings_count}/{slot.max_participants} rez.</span>
                  </div>
                  {slot.bookings_count === 0 && (
                    <button type="button" onClick={() => handleDeleteSlot(slot.id)} disabled={slotPending}
                      className="text-slate-300 hover:text-red-400 transition-colors text-xl leading-none ml-2">
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <TimeslotPicker
            slots={newSlots}
            onChange={setNewSlots}
            isStudyGroup={listing.type === 'study_group'}
          />

          {newSlots.length > 0 && (
            <button type="button" onClick={handleAddSlots} disabled={slotPending}
              className="w-full bg-blue-500 hover:bg-blue-400 disabled:opacity-40 text-white py-2 rounded-xl text-sm font-semibold transition-colors">
              {slotPending ? 'Se salvează...' : `Salvează ${newSlots.length} interval${newSlots.length === 1 ? '' : 'e'} noi`}
            </button>
          )}

          {slotError && <p className="text-xs text-red-500">{slotError}</p>}
        </div>
      )}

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

      {/* Ștergere */}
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
