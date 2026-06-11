'use client'

import { useState } from 'react'

const MONTHS_RO = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie']
const DAYS_RO = ['Lu','Ma','Mi','Jo','Vi','Sâ','Du']

type Session = {
  id: string
  scheduled_at: string
  status: string
  listing: { title: string; id: string }
  tutor: { full_name: string }
  student: { full_name: string }
}

type CalendarDay = { day: number; inMonth: boolean }

function buildCalendarDays(year: number, month: number): CalendarDay[] {
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrev = new Date(year, month, 0).getDate()
  const offset = firstWeekday === 0 ? 6 : firstWeekday - 1
  const days: CalendarDay[] = []
  for (let i = offset - 1; i >= 0; i--) days.push({ day: daysInPrev - i, inMonth: false })
  for (let d = 1; d <= daysInMonth; d++) days.push({ day: d, inMonth: true })
  const remaining = 42 - days.length
  for (let d = 1; d <= remaining; d++) days.push({ day: d, inMonth: false })
  return days
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
}
const STATUS_LABELS: Record<string, string> = {
  pending: 'În așteptare',
  confirmed: 'Confirmată',
  cancelled: 'Anulată',
}

export default function CalendarClient({ sessions, userId }: { sessions: Session[]; userId: string }) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState<string | null>(null)

  const days = buildCalendarDays(viewYear, viewMonth)

  // Zile care au sesiuni in luna curenta
  const sessionDays = new Set(
    sessions
      .filter(s => {
        const d = new Date(s.scheduled_at)
        return d.getFullYear() === viewYear && d.getMonth() === viewMonth
      })
      .map(s => new Date(s.scheduled_at).getDate())
  )

  // Sesiuni pentru ziua selectata
  const selectedSessions = selected
    ? sessions.filter(s => {
        const d = new Date(s.scheduled_at)
        const [sy, sm, sd] = selected.split('-').map(Number)
        return d.getFullYear() === sy && d.getMonth() === sm && d.getDate() === sd
      })
    : []

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
    setSelected(null)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
    setSelected(null)
  }
  function isToday(day: number, inMonth: boolean) {
    return inMonth && day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear()
  }
  function dayKey(day: number) {
    return `${viewYear}-${viewMonth}-${day}`
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Calendar meditații</h1>
        <p className="text-sm text-slate-400 mt-1">Urmărește și gestionează sesiunile tale</p>
      </div>

      <div className="flex gap-6 items-start">
        {/* Calendar */}
        <div className="flex-1 bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                </svg>
              </button>
              <h2 className="text-lg font-bold text-slate-800 w-44 text-center">{MONTHS_RO[viewMonth]} {viewYear}</h2>
              <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <button
              onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setSelected(null) }}
              className="px-4 py-1.5 rounded-lg text-sm font-medium border border-blue-200 text-blue-500 hover:bg-blue-50 transition-colors"
            >
              Azi
            </button>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-100">
            {DAYS_RO.map(d => (
              <div key={d} className="py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((cell, i) => {
              const todayCell = isToday(cell.day, cell.inMonth)
              const isSelected = selected === dayKey(cell.day) && cell.inMonth
              const hasSession = cell.inMonth && sessionDays.has(cell.day)

              return (
                <button
                  key={i}
                  disabled={!cell.inMonth}
                  onClick={() => cell.inMonth && setSelected(isSelected ? null : dayKey(cell.day))}
                  className={`
                    relative h-14 flex flex-col items-center justify-start pt-2 text-sm transition-colors
                    ${!cell.inMonth ? 'text-slate-300 cursor-default' : 'hover:bg-blue-50/60 cursor-pointer'}
                    ${isSelected && !todayCell ? 'bg-blue-50' : ''}
                    ${i % 7 !== 6 ? 'border-r border-slate-50' : ''}
                    ${i < 35 ? 'border-b border-slate-50' : ''}
                  `}
                >
                  <span className={`
                    w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium
                    ${todayCell ? 'bg-blue-500 text-white font-bold' : ''}
                    ${isSelected && !todayCell ? 'bg-blue-100 text-blue-600' : ''}
                    ${!todayCell && !isSelected && cell.inMonth ? 'text-slate-700' : ''}
                  `}>
                    {cell.day}
                  </span>
                  {hasSession && (
                    <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-blue-500" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Detalii zi selectata */}
        <div className="w-72 flex-shrink-0 bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm p-5">
          {selected ? (
            <>
              <h3 className="font-semibold text-slate-700 mb-4 text-sm">
                {selected.split('-')[2]} {MONTHS_RO[parseInt(selected.split('-')[1])]} {selected.split('-')[0]}
              </h3>
              {selectedSessions.length > 0 ? (
                <div className="space-y-3">
                  {selectedSessions.map(s => {
                    const time = new Date(s.scheduled_at).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })
                    const isStudent = s.student.full_name !== undefined
                    return (
                      <a key={s.id} href={`/listing/${s.listing.id}`} className="block bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-xl p-3 transition-all">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-slate-800 text-sm">{time}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status]}`}>
                            {STATUS_LABELS[s.status]}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 line-clamp-1">{s.listing.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">cu {s.tutor.full_name}</p>
                      </a>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <p className="text-sm">Nicio sesiune în această zi</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-8 h-8 mx-auto mb-2 text-slate-200">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              <p className="text-sm">Selectează o zi</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
