'use client'

import ReviewModal from './ReviewModal'
import { useState } from 'react'

const MONTHS_RO = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie']
const DAYS_RO = ['Lu','Ma','Mi','Jo','Vi','Sâ','Du']

const TYPE_CONFIG: Record<string, { label: string; badgeClass: string; dotClass: string; glowStyle: string }> = {
  tutoring:    { label: 'Meditație',     badgeClass: 'bg-green-100 text-green-700',   dotClass: 'bg-green-500',  glowStyle: '0 0 8px 2px rgba(34,197,94,0.55)' },
  study_group: { label: 'Grup de studiu', badgeClass: 'bg-purple-100 text-purple-700', dotClass: 'bg-purple-500', glowStyle: '0 0 8px 2px rgba(168,85,247,0.55)' },
  material:    { label: 'Material',       badgeClass: 'bg-blue-100 text-blue-700',     dotClass: 'bg-blue-500',   glowStyle: '0 0 8px 2px rgba(59,130,246,0.55)' },
  project:     { label: 'Proiect',        badgeClass: 'bg-orange-100 text-orange-700', dotClass: 'bg-orange-500', glowStyle: '0 0 8px 2px rgba(249,115,22,0.55)' },
}

type Session = {
  id: string
  scheduled_at: string
  status: string
  tutor_id: string
  student_id: string
  listing: { title: string; id: string; type: string } | null
  tutor: { full_name: string } | null
  student: { full_name: string } | null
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

function fmtTime(isoStr: string) {
  return new Date(isoStr).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })
}

type ReviewModal = { sessionId: string; revieweeId: string; revieweeName: string }

export default function CalendarClient({
  sessions,
  userId,
  reviewableIds = [],
}: {
  sessions: Session[]
  userId: string
  reviewableIds?: string[]
}) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [reviewModal, setReviewModal] = useState<ReviewModal | null>(null)
  const [doneReviewIds, setDoneReviewIds] = useState<Set<string>>(new Set())

  const canReview = (sessionId: string) =>
    reviewableIds.includes(sessionId) && !doneReviewIds.has(sessionId)

  const days = buildCalendarDays(viewYear, viewMonth)

  // Grupează sesiunile pe ziua lunii curente
  const sessionsByDay = new Map<number, Session[]>()
  sessions.forEach(s => {
    const d = new Date(s.scheduled_at)
    if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
      const day = d.getDate()
      if (!sessionsByDay.has(day)) sessionsByDay.set(day, [])
      sessionsByDay.get(day)!.push(s)
    }
  })

  const selectedSessions = selectedDay
    ? (sessionsByDay.get(selectedDay) ?? []).sort(
        (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
      )
    : []

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
    setSelectedDay(null)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
    setSelectedDay(null)
  }

  return (
    <>
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Calendar</h1>
        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Sesiunile tale rezervate</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 items-start">

        {/* Calendar grid */}
        <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">

          {/* Header lună */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                </svg>
              </button>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 text-center min-w-[130px]">
                {MONTHS_RO[viewMonth]} {viewYear}
              </h2>
              <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <button
              onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setSelectedDay(null) }}
              className="px-3 py-1.5 rounded-lg text-sm font-medium border border-blue-200 text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
            >
              Azi
            </button>
          </div>

          {/* Zile săptămână */}
          <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800">
            {DAYS_RO.map(d => (
              <div key={d} className="py-2 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">{d}</div>
            ))}
          </div>

          {/* Celule calendar */}
          <div className="grid grid-cols-7">
            {days.map((cell, i) => {
              const isToday = cell.inMonth
                && cell.day === today.getDate()
                && viewMonth === today.getMonth()
                && viewYear === today.getFullYear()
              const isSelected = cell.inMonth && selectedDay === cell.day
              const daySessions = cell.inMonth ? (sessionsByDay.get(cell.day) ?? []) : []
              // Tipuri unice de sesiuni din această zi
              const uniqueTypes = [...new Set(daySessions.map(s => s.listing?.type ?? 'tutoring'))]

              return (
                <button
                  key={i}
                  disabled={!cell.inMonth}
                  onClick={() => {
                    if (!cell.inMonth) return
                    setSelectedDay(isSelected ? null : cell.day)
                  }}
                  className={`
                    relative h-12 sm:h-16 flex flex-col items-center justify-start pt-1.5 sm:pt-2 text-sm transition-colors
                    ${!cell.inMonth ? 'text-slate-300 dark:text-slate-700 cursor-default' : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800'}
                    ${isSelected ? 'bg-blue-50 dark:bg-blue-900/30' : ''}
                    ${i % 7 !== 6 ? 'border-r border-slate-50 dark:border-slate-800' : ''}
                    ${i < 35 ? 'border-b border-slate-50 dark:border-slate-800' : ''}
                  `}
                >
                  {/* Număr zi */}
                  <span className={`
                    w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium mb-1
                    ${isToday ? 'bg-blue-500 text-white font-bold' : ''}
                    ${isSelected && !isToday ? 'bg-blue-100 text-blue-700 font-semibold' : ''}
                    ${!isToday && !isSelected && cell.inMonth ? 'text-slate-700' : ''}
                  `}>
                    {cell.day}
                  </span>

                  {/* Doturi colorate cu glow */}
                  {uniqueTypes.length > 0 && (
                    <div className="flex gap-1 items-center">
                      {uniqueTypes.slice(0, 3).map(t => {
                        const cfg = TYPE_CONFIG[t] ?? TYPE_CONFIG.tutoring
                        return (
                          <span
                            key={t}
                            className={`w-2 h-2 rounded-full ${cfg.dotClass} flex-shrink-0`}
                            style={{ boxShadow: cfg.glowStyle }}
                          />
                        )
                      })}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Panou dreapta — detalii zi selectată */}
        <div className="w-full lg:w-72 lg:flex-shrink-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">

          {selectedDay ? (
            <>
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm">
                  {selectedDay} {MONTHS_RO[viewMonth]} {viewYear}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedSessions.length === 0
                    ? 'Nicio sesiune'
                    : `${selectedSessions.length} sesiune${selectedSessions.length > 1 ? 'i' : ''}`}
                </p>
              </div>

              <div className="p-4 space-y-3 max-h-[420px] overflow-y-auto">
                {selectedSessions.length > 0 ? (
                  selectedSessions.map(s => {
                    const type = s.listing?.type ?? 'tutoring'
                    const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.tutoring
                    const isTutor = userId === s.tutor_id
                    const otherPerson = isTutor ? s.student?.full_name : s.tutor?.full_name
                    const otherPersonId = isTutor ? s.student_id : s.tutor_id
                    const time = fmtTime(s.scheduled_at)

                    // The listing is null when it is no longer visible (inactive, blocked or
                    // its author suspended): the card is then shown without a link.
                    const body = (
                      <>
                        <div
                          className="w-1 rounded-full flex-shrink-0"
                          style={{
                            background: cfg.dotClass.includes('green') ? '#22c55e'
                              : cfg.dotClass.includes('purple') ? '#a855f7'
                              : cfg.dotClass.includes('orange') ? '#f97316'
                              : '#3b82f6',
                            boxShadow: cfg.glowStyle,
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cfg.badgeClass}`}>
                              {cfg.label}
                            </span>
                            <span className="text-xs font-bold text-slate-700 flex-shrink-0">{time}</span>
                          </div>
                          <p className="text-sm font-semibold text-slate-800 line-clamp-2 group-hover:text-blue-600 transition-colors">
                            {s.listing?.title ?? 'Sesiune'}
                          </p>
                          {otherPerson && (
                            <p className="text-xs text-slate-400 mt-1">cu {otherPerson}</p>
                          )}
                        </div>
                      </>
                    )

                    return (
                      <div key={s.id} className="border border-slate-100 rounded-xl p-3.5 hover:border-slate-200 transition-all group">
                        {s.listing
                          ? <a href={`/listing/${s.listing.id}`} className="flex gap-3">{body}</a>
                          : <div className="flex gap-3">{body}</div>}

                        {canReview(s.id) && (
                          <button
                            onClick={() => setReviewModal({
                              sessionId: s.id,
                              revieweeId: otherPersonId,
                              revieweeName: otherPerson ?? '',
                            })}
                            className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-amber-400">
                              <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
                            </svg>
                            Lasă un review
                          </button>
                        )}
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-8">
                    <p className="text-sm text-slate-400">Nicio sesiune în această zi</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 px-5 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10 text-slate-200 mb-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              <p className="text-sm text-slate-400">Apasă pe o zi pentru a vedea sesiunile</p>
              {sessions.length === 0 && (
                <p className="text-xs text-slate-300 mt-2">Nu ai nicio rezervare încă</p>
              )}
            </div>
          )}
        </div>
      </div>
    </main>

    {reviewModal && (
      <ReviewModal
        sessionId={reviewModal.sessionId}
        revieweeId={reviewModal.revieweeId}
        revieweeName={reviewModal.revieweeName}
        onClose={() => setReviewModal(null)}
        onDone={() => {
          setDoneReviewIds(prev => new Set([...prev, reviewModal.sessionId]))
          setReviewModal(null)
        }}
      />
    )}
  </>
  )
}
