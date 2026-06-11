'use client'

import { useState } from 'react'
import { bookSession } from '@/app/actions/sessions'

const MONTHS_RO = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie']
const DAYS_SHORT = ['Lu','Ma','Mi','Jo','Vi','Sâ','Du']
const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00']

function buildDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = firstDay === 0 ? 6 : firstDay - 1
  const days: { day: number; inMonth: boolean }[] = []
  const daysInPrev = new Date(year, month, 0).getDate()
  for (let i = offset - 1; i >= 0; i--) days.push({ day: daysInPrev - i, inMonth: false })
  for (let d = 1; d <= daysInMonth; d++) days.push({ day: d, inMonth: true })
  const rem = 42 - days.length
  for (let d = 1; d <= rem; d++) days.push({ day: d, inMonth: false })
  return days
}

export default function BookingPanel({ listingId, tutorId }: { listingId: string; tutorId: string }) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const days = buildDays(year, month)

  function isPast(day: number) {
    const d = new Date(year, month, day)
    d.setHours(0, 0, 0, 0)
    const t = new Date(); t.setHours(0, 0, 0, 0)
    return d < t
  }

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
    setSelectedDay(null); setSelectedTime(null)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
    setSelectedDay(null); setSelectedTime(null)
  }

  async function handleBook() {
    if (!selectedDay || !selectedTime) return
    setLoading(true)
    setError('')
    const [h, m] = selectedTime.split(':').map(Number)
    const dt = new Date(year, month, selectedDay, h, m)
    const result = await bookSession(listingId, tutorId, dt.toISOString())
    setLoading(false)
    if (result?.error) { setError(result.error); return }
    setSuccess(true)
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
        <div className="text-3xl mb-2">✅</div>
        <p className="font-semibold text-green-800 mb-1">Programare trimisă!</p>
        <p className="text-sm text-green-600">
          Sesiunea pentru {selectedDay} {MONTHS_RO[month]}, ora {selectedTime} a fost înregistrată.
          O poți vedea în <a href="/calendar" className="underline font-medium">calendar</a>.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white/80 backdrop-blur-sm border border-slate-100 rounded-2xl p-5 shadow-sm">
      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-blue-500">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
        Programează o sesiune
      </h3>

      {/* Calendar compact */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-slate-700">{MONTHS_RO[month]} {year}</span>
          <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-7 mb-1">
          {DAYS_SHORT.map(d => (
            <div key={d} className="text-center text-xs font-medium text-slate-400 py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {days.map((cell, i) => {
            const past = cell.inMonth && isPast(cell.day)
            const isToday = cell.inMonth && cell.day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
            const isSelected = cell.inMonth && selectedDay === cell.day

            return (
              <button
                key={i}
                disabled={!cell.inMonth || past}
                onClick={() => { setSelectedDay(cell.day); setSelectedTime(null) }}
                className={`
                  h-7 w-full rounded-lg text-xs font-medium transition-all
                  ${!cell.inMonth ? 'text-slate-200 cursor-default' : ''}
                  ${cell.inMonth && past ? 'text-slate-300 cursor-not-allowed' : ''}
                  ${cell.inMonth && !past && !isSelected ? 'text-slate-700 hover:bg-blue-50' : ''}
                  ${isToday && !isSelected ? 'ring-1 ring-blue-400 text-blue-600' : ''}
                  ${isSelected ? 'bg-blue-500 text-white' : ''}
                `}
              >
                {cell.day}
              </button>
            )
          })}
        </div>
      </div>

      {/* Ore */}
      {selectedDay && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Selectează ora — {selectedDay} {MONTHS_RO[month]}
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {TIME_SLOTS.map(t => (
              <button
                key={t}
                onClick={() => setSelectedTime(t)}
                className={`py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  selectedTime === t
                    ? 'bg-blue-500 text-white border-blue-500'
                    : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">{error}</p>
      )}

      <button
        onClick={handleBook}
        disabled={!selectedDay || !selectedTime || loading}
        className="w-full bg-blue-500 hover:bg-blue-400 disabled:opacity-40 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm shadow-blue-200"
      >
        {loading ? 'Se trimite...' : 'Programează-te →'}
      </button>
    </div>
  )
}
