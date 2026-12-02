import { revalidatePath } from 'next/cache'
import { describe, expect, it, vi } from 'vitest'
import { bookSession } from '@/app/actions/sessions'
import { resend } from '@/lib/resend'
import { adminDb, eqValue, serverDb as db } from '../helpers/supabase'

const TUTOR = { id: 'user-tutor', email: 'tutor@example.com' }
const STUDENT = { id: 'user-student', email: 'student@example.com' }
const WHEN = '2027-02-01T10:00:00.000Z'

const send = vi.mocked(resend.emails.send)

/** The listing as the server reads it (user-scoped client, RLS applies). */
function listingOwnedBy(authorId: string | null) {
  db.on('listings', 'select', { data: authorId ? { author_id: authorId } : null })
}

function seedAdminData() {
  adminDb.setAuthUsers([TUTOR, STUDENT])
  adminDb.on('profiles', 'select', { data: { full_name: 'Ion Student' } }, c => eqValue(c, 'id') === STUDENT.id)
  adminDb.on('profiles', 'select', { data: { full_name: 'Tutore' } }, c => eqValue(c, 'id') === TUTOR.id)
  adminDb.on('listings', 'select', { data: { title: 'Meditații Fizică' } })
}

/** Lets the fire-and-forget email promise settle. */
const flush = () => new Promise(r => setTimeout(r, 0))

describe('bookSession', () => {
  it('requires authentication', async () => {
    await expect(bookSession('listing-1', WHEN)).resolves.toEqual({
      error: 'Trebuie să fii autentificat.',
    })
    expect(db.calls).toHaveLength(0)
  })

  it('reads the tutor from the listing on the server', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()

    await bookSession('listing-1', WHEN)

    const [lookup] = db.callsTo('listings', 'select')
    expect(eqValue(lookup, 'id')).toBe('listing-1')
    expect(lookup.columns).toBe('author_id')
  })

  it('inserts the session with the current user as student and the listing author as tutor', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()

    await expect(bookSession('listing-1', WHEN)).resolves.toEqual({ success: true })

    expect(db.callsTo('sessions', 'insert')[0].payload).toEqual({
      listing_id: 'listing-1',
      student_id: STUDENT.id,
      tutor_id: TUTOR.id,
      scheduled_at: WHEN,
    })
    expect(revalidatePath).toHaveBeenCalledWith('/calendar')
  })

  // Was it.skip in the tests PR: tutorId came from the client, so a student
  // could book their own listing by sending someone else's id.
  it('rejects booking a listing whose author (read from the DB) is the current user', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(STUDENT.id)
    seedAdminData()

    const result = await bookSession('listing-1', WHEN)

    expect(result).toEqual({ error: 'Nu poți rezerva propria sesiune.' })
    expect(db.callsTo('sessions', 'insert')).toHaveLength(0)
    await flush()
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects a listing that does not exist or is not visible (e.g. inactive)', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(null)

    await expect(bookSession('missing', WHEN)).resolves.toEqual({ error: 'Anunțul nu a fost găsit.' })
    expect(db.callsTo('sessions')).toHaveLength(0)
    await flush()
    expect(send).not.toHaveBeenCalled()
  })

  it('returns a generic error and sends no email when the insert fails', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()
    db.on('sessions', 'insert', { error: { message: 'violates row-level security' } })

    await expect(bookSession('listing-1', WHEN)).resolves.toEqual({
      error: 'A apărut o eroare. Încearcă din nou.',
    })
    expect(revalidatePath).not.toHaveBeenCalled()
    await flush()
    expect(send).not.toHaveBeenCalled()
  })

  it('emails the listing author about the new booking', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()

    await bookSession('listing-1', WHEN)

    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    const [email] = send.mock.calls[0]
    expect(email.to).toBe(TUTOR.email)
    expect(email.subject).toBe('Ion Student a rezervat o sesiune la „Meditații Fizică"')
    expect(email.html).toContain('https://app.test/calendar')
    expect(adminDb.getUserByIdCalls).toEqual([TUTOR.id])
  })

  it('uses fallbacks when the student profile and listing title are missing', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    adminDb.setAuthUsers([TUTOR])

    await bookSession('listing-1', WHEN)

    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0][0].subject).toBe('Un student a rezervat o sesiune la „Anunțul tău"')
  })

  it('skips the email when the tutor has no email address', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()
    adminDb.setAuthUsers([{ id: TUTOR.id }])

    await expect(bookSession('listing-1', WHEN)).resolves.toEqual({ success: true })
    await vi.waitFor(() => expect(adminDb.getUserByIdCalls).toContain(TUTOR.id))
    await flush()
    expect(send).not.toHaveBeenCalled()
  })

  it('still reports success when sending the email fails', async () => {
    db.setUser(STUDENT)
    listingOwnedBy(TUTOR.id)
    seedAdminData()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    send.mockRejectedValueOnce(new Error('Resend down'))

    await expect(bookSession('listing-1', WHEN)).resolves.toEqual({ success: true })
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledWith('[notify session]', expect.any(Error)))
    consoleError.mockRestore()
  })
})
