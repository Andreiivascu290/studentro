'use client'

import { useState } from 'react'

export type SlotInput = {
  tempId: string
  date: string
  startTime: string
  endTime: string
  maxParticipants: number
}

type Props = {
  slots: SlotInput[]
  onChange: (slots: SlotInput[]) => void
  isStudyGroup?: boolean
}

const MONTHS_RO = ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec']
const WEEKDAYS = ['Dum','Lun','Mar','Mie','Joi','Vin','Sâm']

function formatLocalDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_RO[d.getMonth()]}`
}

const fieldClass = 'w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white'

export default function TimeslotPicker({ slots, onChange, isStudyGroup = false }: Props) {
  const [adding, setAdding] = useState(false)
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [maxP, setMaxP] = useState(10)
  const [err, setErr] = useState('')

  const today = new Date().toISOString().split('T')[0]

  function addSlot() {
    if (!date) { setErr('Selectează data.'); return }
    if (startTime >= endTime) { setErr('Ora de start trebuie să fie înainte de ora de final.'); return }
    onChange([...slots, {
      tempId: `${date}-${startTime}-${Math.random().toString(36).slice(2)}`,
      date,
      startTime,
      endTime,
      maxParticipants: isStudyGroup ? (maxP || 2) : 1,
    }])
    setAdding(false)
    setErr('')
    setDate('')
  }

  return (
    <div className="space-y-2">
      {slots.map(slot => (
        <div key={slot.tempId} className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-semibold text-blue-800">{formatLocalDate(slot.date)}</span>
            <span className="text-sm text-blue-600">{slot.startTime} – {slot.endTime}</span>
            {isStudyGroup && (
              <span className="text-xs bg-blue-100 text-blue-500 px-2 py-0.5 rounded-full">
                max {slot.maxParticipants} pers.
              </span>
            )}
          </div>
          <button type="button" onClick={() => onChange(slots.filter(s => s.tempId !== slot.tempId))}
            className="text-blue-300 hover:text-red-400 transition-colors text-xl leading-none ml-3 flex-shrink-0">
            ×
          </button>
        </div>
      ))}

      {adding ? (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Data</label>
            <input type="date" min={today} value={date} onChange={e => setDate(e.target.value)} className={fieldClass} />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Ora start</label>
              <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className={fieldClass} />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Ora final</label>
              <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className={fieldClass} />
            </div>
          </div>
          {isStudyGroup && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Locuri maxime în grup</label>
              <input type="number" min={2} max={200} value={maxP}
                onChange={e => setMaxP(parseInt(e.target.value) || 2)}
                className="w-28 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
            </div>
          )}
          {err && <p className="text-xs text-red-500">{err}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={addSlot}
              className="flex-1 bg-blue-500 hover:bg-blue-400 text-white py-2 rounded-xl text-sm font-semibold transition-colors">
              Adaugă interval
            </button>
            <button type="button" onClick={() => { setAdding(false); setErr('') }}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              Anulează
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)}
          className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-sm text-slate-400 hover:border-blue-300 hover:text-blue-500 transition-colors font-medium">
          + Adaugă interval orar
        </button>
      )}
    </div>
  )
}
