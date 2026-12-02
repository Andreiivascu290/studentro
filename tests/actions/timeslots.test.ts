import { revalidatePath } from 'next/cache'
import { describe, expect, it } from 'vitest'
import { addTimeslotsToListing, bookTimeslot, deleteTimeslot } from '@/app/actions/timeslots'
import { eqValue, serverDb as db } from '../helpers/supabase'

const AUTHOR = { id: 'user-author' }
const STUDENT = { id: 'user-student' }

const slot = { starts_at: '2027-01-10T10:00:00Z', ends_at: '2027-01-10T11:00:00Z', max_participants: 2 }

describe('bookTimeslot', () => {
  it('returns not_authenticated and does not call the RPC when logged out', async () => {
    await expect(bookTimeslot('slot-1')).resolves.toEqual({ error: 'not_authenticated' })
    expect(db.rpcCalls).toHaveLength(0)
  })

  it('books through the atomic book_timeslot RPC', async () => {
    db.setUser(STUDENT)

    await expect(bookTimeslot('slot-1')).resolves.toEqual({})
    expect(db.rpcCalls).toEqual([{ fn: 'book_timeslot', args: { p_timeslot_id: 'slot-1' } }])
    expect(revalidatePath).toHaveBeenCalledWith('/calendar')
  })

  // The rules themselves (own listing, past slot, full slot, double booking)
  // live in the book_timeslot SQL function; the action maps its exceptions.
  it.each([
    ['cannot_book_own', 'cannot_book_own'],
    ['slot_in_past', 'slot_in_past'],
    ['slot_full', 'slot_full'],
    ['already_booked', 'already_booked'],
    ['slot_not_found', 'slot_not_found'],
    ['suspended', 'suspended'],
  ])('maps the RPC exception "%s" to error "%s"', async (raised, expected) => {
    db.setUser(STUDENT)
    db.onRpc('book_timeslot', { error: { message: raised } })

    await expect(bookTimeslot('slot-1')).resolves.toEqual({ error: expected })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('recognises the code inside a longer Postgres message', async () => {
    db.setUser(STUDENT)
    db.onRpc('book_timeslot', { error: { message: 'P0001: slot_full (CONTEXT: PL/pgSQL)' } })

    await expect(bookTimeslot('slot-1')).resolves.toEqual({ error: 'slot_full' })
  })

  it('maps any other RPC error (e.g. listing_not_found) to "unknown"', async () => {
    db.setUser(STUDENT)
    db.onRpc('book_timeslot', { error: { message: 'listing_not_found' } })

    await expect(bookTimeslot('slot-1')).resolves.toEqual({ error: 'unknown' })
  })
})

describe('addTimeslotsToListing', () => {
  it('returns not_authenticated when logged out', async () => {
    await expect(addTimeslotsToListing('listing-1', [slot])).resolves.toEqual({ error: 'not_authenticated' })
    expect(db.calls).toHaveLength(0)
  })

  it('rejects users who are not the listing author', async () => {
    db.setUser(STUDENT)
    db.on('listings', 'select', { data: { author_id: AUTHOR.id } })

    await expect(addTimeslotsToListing('listing-1', [slot])).resolves.toEqual({ error: 'unauthorized' })
    expect(db.callsTo('listing_timeslots')).toHaveLength(0)
  })

  it('rejects when the listing does not exist', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'select', { data: null })

    await expect(addTimeslotsToListing('missing', [slot])).resolves.toEqual({ error: 'unauthorized' })
    expect(db.callsTo('listing_timeslots')).toHaveLength(0)
  })

  it('inserts the slots for the author and revalidates the listing pages', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'select', { data: { author_id: AUTHOR.id } })

    await expect(addTimeslotsToListing('listing-1', [slot])).resolves.toEqual({})

    expect(db.callsTo('listing_timeslots', 'insert')[0].payload).toEqual([{ listing_id: 'listing-1', ...slot }])
    expect(revalidatePath).toHaveBeenCalledWith('/listing/listing-1')
    expect(revalidatePath).toHaveBeenCalledWith('/listing/listing-1/edit')
  })

  it('returns the database error when the insert fails', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'select', { data: { author_id: AUTHOR.id } })
    db.on('listing_timeslots', 'insert', { error: { message: 'max_participants check violated' } })

    await expect(addTimeslotsToListing('listing-1', [slot])).resolves.toEqual({
      error: 'max_participants check violated',
    })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  // Not validated anywhere today (neither in this action nor in SQL).
  // Listed as a gap in the final report, not as a regression.
  it.todo('rejects a slot whose ends_at is not after starts_at')
  it.todo('rejects a slot that overlaps another slot of the same listing')
})

describe('deleteTimeslot', () => {
  function slotOwnedBy(authorId: string | null) {
    db.on('listing_timeslots', 'select', {
      data: authorId ? { listing_id: 'listing-1', listings: { author_id: authorId } } : null,
    })
  }

  it('returns not_authenticated when logged out', async () => {
    await expect(deleteTimeslot('slot-1')).resolves.toEqual({ error: 'not_authenticated' })
    expect(db.calls).toHaveLength(0)
  })

  it('rejects users who are not the listing author', async () => {
    db.setUser(STUDENT)
    slotOwnedBy(AUTHOR.id)

    await expect(deleteTimeslot('slot-1')).resolves.toEqual({ error: 'unauthorized' })
    expect(db.callsTo('listing_timeslots', 'delete')).toHaveLength(0)
  })

  it('rejects when the slot does not exist', async () => {
    db.setUser(AUTHOR)
    slotOwnedBy(null)

    await expect(deleteTimeslot('missing')).resolves.toEqual({ error: 'unauthorized' })
    expect(db.callsTo('listing_timeslots', 'delete')).toHaveLength(0)
  })

  it('refuses to delete a slot that has non-cancelled bookings', async () => {
    db.setUser(AUTHOR)
    slotOwnedBy(AUTHOR.id)
    db.on('sessions', 'select', { count: 1 })

    await expect(deleteTimeslot('slot-1')).resolves.toEqual({ error: 'has_bookings' })
    expect(db.callsTo('listing_timeslots', 'delete')).toHaveLength(0)

    const [countQuery] = db.callsTo('sessions', 'select')
    expect(eqValue(countQuery, 'timeslot_id')).toBe('slot-1')
    expect(countQuery.filters).toContainEqual({ fn: 'neq', args: ['status', 'cancelled'] })
  })

  it('deletes a slot without active bookings and revalidates the listing pages', async () => {
    db.setUser(AUTHOR)
    slotOwnedBy(AUTHOR.id)
    db.on('sessions', 'select', { count: 0 })

    await expect(deleteTimeslot('slot-1')).resolves.toEqual({})

    expect(eqValue(db.callsTo('listing_timeslots', 'delete')[0], 'id')).toBe('slot-1')
    expect(revalidatePath).toHaveBeenCalledWith('/listing/listing-1')
    expect(revalidatePath).toHaveBeenCalledWith('/listing/listing-1/edit')
  })

  it('treats a null count as no bookings', async () => {
    db.setUser(AUTHOR)
    slotOwnedBy(AUTHOR.id)
    db.on('sessions', 'select', { count: null })

    await expect(deleteTimeslot('slot-1')).resolves.toEqual({})
  })

  it('returns the database error when the delete fails', async () => {
    db.setUser(AUTHOR)
    slotOwnedBy(AUTHOR.id)
    db.on('sessions', 'select', { count: 0 })
    db.on('listing_timeslots', 'delete', { error: { message: 'fk violation' } })

    await expect(deleteTimeslot('slot-1')).resolves.toEqual({ error: 'fk violation' })
  })
})
