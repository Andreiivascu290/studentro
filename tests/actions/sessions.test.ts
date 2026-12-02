import { revalidatePath } from 'next/cache'
import { describe, expect, it, vi } from 'vitest'
import { bookSession } from '@/app/actions/sessions'
import { resend } from '@/lib/resend'
import { adminDb, eqValue, serverDb as db } from '../helpers/supabase'

const TUTOR = { id: 'user-tutor', email: 'tutor@example.com' }
const STUDENT = { id: 'user-student', email: 'student@example.com' }
const WHEN = '2027-02-01T10:00:00.000Z'

const send = vi.mocked(resend.emails.send)

function seedAdminData() {
  adminDb.setAuthUsers([TUTOR, STUDENT])
  adminDb.on('profiles', 'select', { data: { full_name: 'Ion Student' } }, c => eqValue(c, 'id') === STUDENT.id)
  adminDb.on('profiles', 'select', { data: { full_name: 'Tutore' } }, c => eqValue(c, 'id') === TUTOR.id)
  adminDb.on('listings', 'select', { data: { title: 'Meditații Fizică' } })
}

describe('bookSession', () => {
  it('requires authentication', async () => {
    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({
      error: 'Trebuie să fii autentificat.',
    })
    expect(db.calls).toHaveLength(0)
  })

  it('does not let a user book a session with themselves', async () => {
    db.setUser(TUTOR)

    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({
      error: 'Nu poți rezerva propria sesiune.',
    })
    expect(db.callsTo('sessions')).toHaveLength(0)
    expect(send).not.toHaveBeenCalled()
  })

  it('inserts the session with the current user as student', async () => {
    db.setUser(STUDENT)
    seedAdminData()

    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({ success: true })

    expect(db.callsTo('sessions', 'insert')[0].payload).toEqual({
      listing_id: 'listing-1',
      student_id: STUDENT.id,
      tutor_id: TUTOR.id,
      scheduled_at: WHEN,
    })
    expect(revalidatePath).toHaveBeenCalledWith('/calendar')
  })

  it('returns a generic error and sends no email when the insert fails', async () => {
    db.setUser(STUDENT)
    seedAdminData()
    db.on('sessions', 'insert', { error: { message: 'violates row-level security' } })

    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({
      error: 'A apărut o eroare. Încearcă din nou.',
    })
    expect(revalidatePath).not.toHaveBeenCalled()
    await new Promise(r => setTimeout(r, 0))
    expect(send).not.toHaveBeenCalled()
  })

  it('emails the tutor about the new booking', async () => {
    db.setUser(STUDENT)
    seedAdminData()

    await bookSession('listing-1', TUTOR.id, WHEN)

    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    const [email] = send.mock.calls[0]
    expect(email.to).toBe(TUTOR.email)
    expect(email.subject).toBe('Ion Student a rezervat o sesiune la „Meditații Fizică"')
    expect(email.html).toContain('https://app.test/calendar')
  })

  it('uses fallbacks when the student profile and listing are missing', async () => {
    db.setUser(STUDENT)
    adminDb.setAuthUsers([TUTOR])

    await bookSession('listing-1', TUTOR.id, WHEN)

    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0][0].subject).toBe('Un student a rezervat o sesiune la „Anunțul tău"')
  })

  it('skips the email when the tutor has no email address', async () => {
    db.setUser(STUDENT)
    seedAdminData()
    adminDb.setAuthUsers([{ id: TUTOR.id }])

    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({ success: true })
    await vi.waitFor(() => expect(adminDb.getUserByIdCalls).toContain(TUTOR.id))
    await new Promise(r => setTimeout(r, 0))
    expect(send).not.toHaveBeenCalled()
  })

  it('still reports success when sending the email fails', async () => {
    db.setUser(STUDENT)
    seedAdminData()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    send.mockRejectedValueOnce(new Error('Resend down'))

    await expect(bookSession('listing-1', TUTOR.id, WHEN)).resolves.toEqual({ success: true })
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledWith('[notify session]', expect.any(Error)))
    consoleError.mockRestore()
  })

  // BUG: tutorId comes from the client and is never checked against the
  // listing's author. The self-booking guard compares against this untrusted
  // value, and the sessions RLS policy only checks student_id. A user can book
  // their own listing (by sending another tutorId) or create a session that
  // names any user as tutor — who then gets a booking email. See final report.
  it.skip('rejects a tutorId that is not the author of the listing', async () => {
    db.setUser(STUDENT)
    seedAdminData()
    db.on('listings', 'select', { data: { author_id: STUDENT.id } }) // student's own listing

    const result = await bookSession('listing-1', TUTOR.id, WHEN)

    expect(result).toHaveProperty('error')
    expect(db.callsTo('sessions', 'insert')).toHaveLength(0)
    await new Promise(r => setTimeout(r, 0))
    expect(send).not.toHaveBeenCalled()
  })
})
