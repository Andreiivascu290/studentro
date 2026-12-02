'use client'

import { useState, useTransition } from 'react'
import { bookTimeslot } from '@/app/actions/timeslots'
import Link from 'next/link'

export type TimeslotData = {
  id: string
  starts_at: string
  ends_at: string
  max_participants: number
  bookings_count: number
  is_booked_by_me: boolean
}

type Props = {
  initialSlots: TimeslotData[]
  listingType: 'tutoring' | 'study_group'
  isOwnListing: boolean
  isLoggedIn: boolean
}

const MONTHS_RO = ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec']
const WEEKDAYS = ['Dum','Lun','Mar','Mie','Joi','Vin','Sâm']

function fmtSlot(slot: TimeslotData) {
  const start = new Date(slot.starts_at)
  const end = new Date(slot.ends_at)
  return {
    weekday: WEEKDAYS[start.getDay()],
    day: start.getDate(),
    month: MONTHS_RO[start.getMonth()],
    startTime: start.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }),
    endTime: end.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }),
    isPast: start < new Date(),
  }
}

const ERROR_MESSAGES: Record<string, string> = {
  not_authenticated: 'Trebuie să fii autentificat.',
  cannot_book_own: 'Nu poți rezerva propriul anunț.',
  slot_in_past: 'Acest interval a trecut deja.',
  slot_full: 'Intervalul este deja complet rezervat.',
  already_booked: 'Ai deja o rezervare pe acest interval.',
  slot_not_found: 'Intervalul nu mai este disponibil.',
  suspended: 'Contul tău este suspendat.',
}

export default function TimeslotList({ initialSlots, listingType, isOwnListing, isLoggedIn }: Props) {
  const [slots, setSlots] = useState<TimeslotData[]>(initialSlots)
  const [pending, startTransition] = useTransition()
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const isGroup = listingType === 'study_group'
  const title = isGroup ? 'Alătură-te grupului' : 'Programează o sesiune'

  function handleBook(slotId: string) {
    setBookingId(slotId)
    setError('')
    startTransition(async () => {
      const result = await bookTimeslot(slotId)
      setBookingId(null)
      if (result?.error) {
        setError(ERROR_MESSAGES[result.error] ?? 'A apărut o eroare. Încearcă din nou.')
      } else {
        setSlots(prev => prev.map(s =>
          s.id === slotId
            ? { ...s, bookings_count: s.bookings_count + 1, is_booked_by_me: true }
            : s
        ))
      }
    })
  }

  if (slots.length === 0) {
    return (
      <div className="bg-white/80 backdrop-blur-sm border border-slate-100 rounded-2xl p-6 shadow-sm text-center">
        <p className="text-sm font-semibold text-slate-700 mb-1">{title}</p>
        <p className="text-sm text-slate-400">
          {isOwnListing
            ? 'Nu ai adăugat intervale orare. Editează anunțul pentru a adăuga.'
            : 'Nu există intervale disponibile momentan.'}
        </p>
      </div>
    )
  }

  const mySlots = slots.filter(s => s.is_booked_by_me)
  const upcoming = slots.filter(s => !s.is_booked_by_me && !fmtSlot(s).isPast)
  const past = slots.filter(s => !s.is_booked_by_me && fmtSlot(s).isPast)

  return (
    <div className="bg-white/80 backdrop-blur-sm border border-slate-100 rounded-2xl p-5 shadow-sm">
      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-blue-500">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
        {title}
      </h3>

      {error && (
        <p className="mb-3 text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>
      )}

      {/* My booked slots */}
      {mySlots.length > 0 && (
        <div className="mb-4 space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Rezervările mele</p>
          {mySlots.map(slot => {
            const f = fmtSlot(slot)
            return (
              <div key={slot.id} className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl p-3">
                <div className="text-center w-10 flex-shrink-0">
                  <div className="text-xs text-green-500 font-medium">{f.weekday}</div>
                  <div className="text-xl font-bold text-green-700 leading-tight">{f.day}</div>
                  <div className="text-xs text-green-500">{f.month}</div>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-green-800">{f.startTime} – {f.endTime}</div>
                  {isGroup && (
                    <div className="text-xs text-green-600 mt-0.5">
                      {slot.bookings_count}/{slot.max_participants} participanți
                    </div>
                  )}
                </div>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium flex-shrink-0">
                  Rezervat ✓
                </span>
              </div>
            )
          })}
          <Link href="/calendar" className="block text-center text-xs text-blue-500 hover:underline pt-1">
            Vezi în calendar →
          </Link>
        </div>
      )}

      {/* Owner view: show all slots with booking stats */}
      {isOwnListing ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Intervalele tale</p>
          {slots.map(slot => {
            const f = fmtSlot(slot)
            const remaining = slot.max_participants - slot.bookings_count
            return (
              <div key={slot.id} className={`flex items-center gap-3 border rounded-xl p-3 ${f.isPast ? 'bg-slate-50/50 border-slate-100 opacity-60' : 'bg-slate-50 border-slate-100'}`}>
                <div className="text-center w-10 flex-shrink-0">
                  <div className="text-xs text-slate-400 font-medium">{f.weekday}</div>
                  <div className="text-xl font-bold text-slate-700 leading-tight">{f.day}</div>
                  <div className="text-xs text-slate-400">{f.month}</div>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-700">{f.startTime} – {f.endTime}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {slot.bookings_count}/{slot.max_participants} rezerv{slot.bookings_count === 1 ? 'at' : 'ate'}
                  </div>
                </div>
                {f.isPast ? (
                  <span className="text-xs text-slate-300 flex-shrink-0">Trecut</span>
                ) : remaining === 0 ? (
                  <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full flex-shrink-0">Complet</span>
                ) : (
                  <span className="text-xs bg-blue-50 text-blue-500 px-2 py-1 rounded-full flex-shrink-0">
                    {remaining} loc{remaining === 1 ? '' : 'uri'}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ) : upcoming.length > 0 ? (
        <div className="space-y-2">
          {!isLoggedIn && (
            <div className="text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2 mb-2">
              <Link href="/auth/login" className="text-blue-500 font-medium hover:underline">Autentifică-te</Link> pentru a rezerva un interval.
            </div>
          )}
          {upcoming.map(slot => {
            const f = fmtSlot(slot)
            const isFull = slot.bookings_count >= slot.max_participants
            const isLoading = bookingId === slot.id && pending
            const remaining = slot.max_participants - slot.bookings_count

            return (
              <div key={slot.id} className="flex items-center gap-3 border border-slate-100 bg-slate-50 hover:border-blue-100 hover:bg-blue-50/40 rounded-xl p-3 transition-all">
                <div className="text-center w-10 flex-shrink-0">
                  <div className="text-xs text-slate-400 font-medium">{f.weekday}</div>
                  <div className="text-xl font-bold text-slate-800 leading-tight">{f.day}</div>
                  <div className="text-xs text-slate-400">{f.month}</div>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-800">{f.startTime} – {f.endTime}</div>
                  {isGroup && (
                    <div className="text-xs text-slate-400 mt-0.5">
                      {isFull ? 'Complet' : `${remaining} loc${remaining === 1 ? '' : 'uri'} rămase`}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleBook(slot.id)}
                  disabled={isFull || isLoading || !isLoggedIn}
                  className={`px-4 py-1.5 rounded-xl text-sm font-semibold transition-all flex-shrink-0 ${
                    isFull
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : !isLoggedIn
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-blue-500 hover:bg-blue-400 text-white shadow-sm shadow-blue-100'
                  }`}
                >
                  {isLoading ? '...' : isFull ? 'Complet' : 'Rezervă'}
                </button>
              </div>
            )
          })}
        </div>
      ) : mySlots.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-4">
          {past.length > 0 ? 'Toate intervalele au trecut.' : 'Niciun interval disponibil.'}
        </p>
      ) : null}
    </div>
  )
}
