import { revalidatePath } from 'next/cache'
import { describe, expect, it } from 'vitest'
import { submitReport } from '@/app/actions/reports'
import { submitReview } from '@/app/actions/reviews'
import { serverDb as db } from '../helpers/supabase'

const USER = { id: 'user-1' }

describe('submitReview', () => {
  it('requires authentication', async () => {
    await expect(submitReview('session-1', 'user-2', 5, 'Super')).rejects.toThrow('Trebuie să fii autentificat')
    expect(db.calls).toHaveLength(0)
  })

  it('inserts the review as the current user with a trimmed comment', async () => {
    db.setUser(USER)

    await submitReview('session-1', 'user-2', 4, '  Foarte bun  ')

    expect(db.callsTo('reviews', 'insert')[0].payload).toEqual({
      session_id: 'session-1',
      reviewer_id: USER.id,
      reviewee_id: 'user-2',
      rating: 4,
      comment: 'Foarte bun',
    })
    expect(revalidatePath).toHaveBeenCalledWith('/calendar')
    expect(revalidatePath).toHaveBeenCalledWith('/profile')
  })

  it('stores an empty or whitespace-only comment as null', async () => {
    db.setUser(USER)

    await submitReview('session-1', 'user-2', 5, '   ')

    expect(db.callsTo('reviews', 'insert')[0].payload).toMatchObject({ comment: null })
  })

  // "Only after a confirmed session in the past" is enforced by the RLS policy
  // "reviews: insert own" (migration_reviews.sql), not by this action. Here we
  // check that the database's refusal reaches the caller.
  it('throws the database error when the review is rejected (e.g. session not finished)', async () => {
    db.setUser(USER)
    db.on('reviews', 'insert', { error: { message: 'new row violates row-level security policy for table "reviews"' } })

    await expect(submitReview('session-1', 'user-2', 5, '')).rejects.toThrow('row-level security')
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('throws the database error on a duplicate review for the same session', async () => {
    db.setUser(USER)
    db.on('reviews', 'insert', { error: { message: 'duplicate key value violates unique constraint', code: '23505' } })

    await expect(submitReview('session-1', 'user-2', 5, '')).rejects.toThrow('duplicate key')
  })
})

describe('submitReport', () => {
  it('requires authentication', async () => {
    await expect(submitReport({ listingId: 'listing-1', reason: 'Spam' })).rejects.toThrow('Neautentificat')
    expect(db.calls).toHaveLength(0)
  })

  it('reports a listing as the current user', async () => {
    db.setUser(USER)

    await submitReport({ listingId: 'listing-1', reason: 'Spam' })

    expect(db.callsTo('reports', 'insert')[0].payload).toEqual({
      reporter_id: USER.id,
      listing_id: 'listing-1',
      reported_user_id: null,
      reason: 'Spam',
    })
  })

  it('reports a user as the current user', async () => {
    db.setUser(USER)

    await submitReport({ reportedUserId: 'user-2', reason: 'Comportament abuziv' })

    expect(db.callsTo('reports', 'insert')[0].payload).toEqual({
      reporter_id: USER.id,
      listing_id: null,
      reported_user_id: 'user-2',
      reason: 'Comportament abuziv',
    })
  })

  // Was it.skip in the tests PR: the insert result was ignored, so when the
  // database rejected the report (empty reason, reason > 500 chars, both or
  // neither of listingId / reportedUserId — CHECK constraints in
  // migration_reports.sql) submitReport still resolved and ReportButton
  // showed the success state.
  it('throws when the database rejects the report', async () => {
    db.setUser(USER)
    db.on('reports', 'insert', { error: { message: 'new row violates check constraint "reports_check"' } })

    await expect(
      submitReport({ listingId: 'listing-1', reportedUserId: 'user-2', reason: 'x' }),
    ).rejects.toThrow('new row violates check constraint "reports_check"')
  })

  it('resolves when the insert succeeds', async () => {
    db.setUser(USER)

    await expect(submitReport({ listingId: 'listing-1', reason: 'Spam' })).resolves.toBeUndefined()
  })
})
