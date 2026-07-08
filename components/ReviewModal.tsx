'use client'

import { submitReview } from '@/app/actions/reviews'
import { useTransition, useState } from 'react'

export default function ReviewModal({
  sessionId,
  revieweeId,
  revieweeName,
  onClose,
  onDone,
}: {
  sessionId: string
  revieweeId: string
  revieweeName: string
  onClose: () => void
  onDone: () => void
}) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const displayed = hovered || rating

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (rating === 0) { setError('Selectează un număr de stele.'); return }
    setError('')
    startTransition(async () => {
      try {
        await submitReview(sessionId, revieweeId, rating, comment)
        onDone()
      } catch (err: any) {
        setError(err.message ?? 'Eroare la trimitere.')
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-transparent dark:border-slate-800 w-full max-w-sm p-6 z-10">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Lasă un review</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          Cum a fost sesiunea cu <span className="font-medium text-slate-700 dark:text-slate-200">{revieweeName}</span>?
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Stars */}
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="w-9 h-9"
                >
                  <path
                    fill={displayed >= star ? '#f59e0b' : '#e2e8f0'}
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    className="transition-colors"
                  />
                </svg>
              </button>
            ))}
          </div>

          {rating > 0 && (
            <p className="text-center text-sm font-medium text-amber-500">
              {['', 'Slab', 'Acceptabil', 'Bun', 'Foarte bun', 'Excelent'][rating]}
            </p>
          )}

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Comentariu <span className="text-slate-400 font-normal">(opțional)</span>
            </label>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Descrie experiența ta..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400/50 resize-none transition"
            />
            <p className="text-right text-xs text-slate-400 mt-1">{comment.length}/500</p>
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={pending || rating === 0}
            className="w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm shadow-blue-200"
          >
            {pending ? 'Se trimite...' : 'Trimite review'}
          </button>
        </form>
      </div>
    </div>
  )
}
