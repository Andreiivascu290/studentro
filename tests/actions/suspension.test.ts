import { revalidatePath } from 'next/cache'
import { describe, expect, it } from 'vitest'
import { toggleFavorite } from '@/app/actions/favorites'
import { createListing, deleteListing, updateListing } from '@/app/actions/listing'
import { findOrCreateConversation } from '@/app/actions/messages'
import { completeOnboarding, updateProfile } from '@/app/actions/profile'
import { submitReport } from '@/app/actions/reports'
import { submitReview } from '@/app/actions/reviews'
import { bookSession } from '@/app/actions/sessions'
import { addTimeslotsToListing, bookTimeslot, deleteTimeslot } from '@/app/actions/timeslots'
import { isSuspended, SUSPENDED_MESSAGE } from '@/lib/suspension'
import { eqValue, serverDb as db } from '../helpers/supabase'

const USER = { id: 'user-suspended' }

const slot = { starts_at: '2027-01-10T10:00:00Z', ends_at: '2027-01-10T11:00:00Z', max_participants: 1 }

const listingInput = {
  title: 'T', description: 'D', type: 'tutoring' as const, price: null, faculty_id: null,
  institution_id: null, targetAll: true, facultyIds: [], targetAllSpecializations: true, specializationIds: [],
}

const profileInput = {
  full_name: 'X', bio: null, mode: 'both' as const, avatar_url: null, banner_color: 'blue', banner_url: null,
  institution_id: null, faculty_id: null, specialization_id: null, year_of_study: null,
}

const onboardingInput = {
  mode: 'both' as const, institution_id: 'i', faculty_id: 'f', specialization_id: 's',
  verification_type: 'student' as const,
}

type Outcome = { throws: string } | { returns: unknown }

// Every server action that writes on behalf of the user, with how it reports
// the suspension in its existing error style.
const cases: Array<[string, () => Promise<unknown>, Outcome]> = [
  ['createListing', () => createListing(listingInput), { throws: SUSPENDED_MESSAGE }],
  ['updateListing', () => updateListing('listing-1', listingInput), { throws: SUSPENDED_MESSAGE }],
  ['deleteListing', () => deleteListing('listing-1'), { returns: { error: SUSPENDED_MESSAGE } }],
  ['addTimeslotsToListing', () => addTimeslotsToListing('listing-1', [slot]), { returns: { error: 'suspended' } }],
  ['deleteTimeslot', () => deleteTimeslot('slot-1'), { returns: { error: 'suspended' } }],
  ['bookTimeslot', () => bookTimeslot('slot-1'), { returns: { error: 'suspended' } }],
  ['bookSession', () => bookSession('listing-1', '2027-01-10T10:00:00Z'), { returns: { error: SUSPENDED_MESSAGE } }],
  ['submitReview', () => submitReview('session-1', 'user-2', 5, ''), { throws: SUSPENDED_MESSAGE }],
  ['submitReport', () => submitReport({ listingId: 'listing-1', reason: 'Spam' }), { throws: SUSPENDED_MESSAGE }],
  ['toggleFavorite', () => toggleFavorite('listing-1'), { throws: SUSPENDED_MESSAGE }],
  ['updateProfile', () => updateProfile(profileInput), { throws: SUSPENDED_MESSAGE }],
  ['completeOnboarding', () => completeOnboarding(onboardingInput), { throws: SUSPENDED_MESSAGE }],
  ['findOrCreateConversation', () => findOrCreateConversation('user-2', 'listing-1'), { throws: SUSPENDED_MESSAGE }],
]

describe('suspended accounts cannot write', () => {
  it.each(cases)('%s is refused before any write', async (_name, run, outcome) => {
    db.setUser(USER)
    db.on('profiles', 'select', { data: { is_suspended: true } })

    if ('throws' in outcome) {
      await expect(run()).rejects.toThrow(outcome.throws)
    } else {
      await expect(run()).resolves.toEqual(outcome.returns)
    }

    expect(db.calls.filter(c => c.op !== 'select')).toHaveLength(0)
    expect(db.rpcCalls).toHaveLength(0)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it.each(cases)('%s checks the suspension of the current user', async (_name, run) => {
    db.setUser(USER)
    db.on('profiles', 'select', { data: { is_suspended: true } })

    await run().catch(() => undefined)

    const lookup = db.callsTo('profiles', 'select').find(c => c.columns === 'is_suspended')
    expect(lookup).toBeDefined()
    expect(eqValue(lookup!, 'id')).toBe(USER.id)
  })
})

describe('isSuspended', () => {
  it('is true only when the profile says is_suspended = true', async () => {
    db.on('profiles', 'select', { data: { is_suspended: true } })
    await expect(isSuspended(db.client as never, 'u')).resolves.toBe(true)

    db.on('profiles', 'select', { data: { is_suspended: false } })
    await expect(isSuspended(db.client as never, 'u')).resolves.toBe(false)

    db.on('profiles', 'select', { data: null })
    await expect(isSuspended(db.client as never, 'u')).resolves.toBe(false)
  })
})
