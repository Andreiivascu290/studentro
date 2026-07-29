'use client'

import { submitReport } from '@/app/actions/reports'
import { useRef, useState, useTransition } from 'react'

const REASONS = [
  'Conținut fals sau înșelător',
  'Spam sau publicitate nesolicitată',
  'Conținut ofensator sau abuziv',
  'Preț nepotrivit sau tentativă de fraudă',
  'Profil fals sau uzurpare identitate',
  'Alt motiv',
]

type Props = {
  listingId?: string
  reportedUserId?: string
}

export default function ReportButton({ listingId, reportedUserId }: Props) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('')
  const [other, setOther] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const dialogRef = useRef<HTMLDialogElement>(null)

  function openModal() {
    setOpen(true)
    setDone(false)
    setError('')
    setSelected('')
    setOther('')
  }

  function closeModal() {
    setOpen(false)
  }

  function handleSubmit() {
    const reason = selected === 'Alt motiv' ? other.trim() : selected
    if (!reason) { setError('Selectează un motiv.'); return }
    if (selected === 'Alt motiv' && reason.length < 5) { setError('Descrie motivul (minim 5 caractere).'); return }

    startTransition(async () => {
      try {
        await submitReport({ listingId, reportedUserId, reason })
        setDone(true)
      } catch {
        setError('A apărut o eroare. Încearcă din nou.')
      }
    })
  }

  return (
    <>
      <button
        onClick={openModal}
        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 dark:hover:text-red-400 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
        </svg>
        Raportează
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl w-full max-w-sm p-6">

            {done ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-green-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Raport trimis</h3>
                <p className="text-sm text-slate-400 dark:text-slate-500 mb-4">Mulțumim. Vom analiza raportul în curând.</p>
                <button onClick={closeModal} className="text-sm text-blue-500 hover:text-blue-400 font-medium">
                  Închide
                </button>
              </div>
            ) : (
              <>
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">
                  Raportează {listingId ? 'anunțul' : 'profilul'}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                  Selectează motivul raportului. Raportul va fi analizat de echipa noastră.
                </p>

                <div className="space-y-2 mb-4">
                  {REASONS.map(r => (
                    <label key={r} className="flex items-center gap-2.5 cursor-pointer group">
                      <input
                        type="radio"
                        name="reason"
                        value={r}
                        checked={selected === r}
                        onChange={() => { setSelected(r); setError('') }}
                        className="accent-blue-500"
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors">
                        {r}
                      </span>
                    </label>
                  ))}
                </div>

                {selected === 'Alt motiv' && (
                  <textarea
                    value={other}
                    onChange={e => setOther(e.target.value)}
                    placeholder="Descrie motivul..."
                    rows={3}
                    maxLength={500}
                    className="w-full text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/40 resize-none mb-3"
                  />
                )}

                {error && (
                  <p className="text-xs text-red-500 mb-3">{error}</p>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={closeModal}
                    className="flex-1 py-2 text-sm text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Anulează
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={pending}
                    className="flex-1 py-2 text-sm font-semibold text-white bg-red-500 hover:bg-red-400 rounded-xl disabled:opacity-50 transition-colors"
                  >
                    {pending ? 'Se trimite...' : 'Trimite raport'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
