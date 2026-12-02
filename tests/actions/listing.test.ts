import { describe, expect, it } from 'vitest'
import { createListing, deleteListing, updateListing } from '@/app/actions/listing'
import { eqValue, serverDb as db } from '../helpers/supabase'

const AUTHOR = { id: 'user-author' }
const OTHER = { id: 'user-other' }

const baseCreate = {
  title: 'Meditații Algebră',
  description: 'Pregătire examen',
  type: 'tutoring' as const,
  price: 50,
  faculty_id: 'fac-1',
  institution_id: 'inst-1',
  targetAll: false,
  facultyIds: [] as string[],
  targetAllSpecializations: true,
  specializationIds: [] as string[],
}

const baseUpdate = {
  title: 'Titlu nou',
  description: 'Descriere nouă',
  price: 80,
  targetAll: false,
  facultyIds: [] as string[],
  targetAllSpecializations: true,
  specializationIds: [] as string[],
}

function listingCreated(id = 'listing-1') {
  db.on('listings', 'insert', { data: { id } })
}

function listingOwnedBy(authorId: string | null) {
  db.on('listings', 'select', { data: authorId ? { author_id: authorId } : null })
}

describe('createListing', () => {
  it('redirects to login and writes nothing when logged out', async () => {
    await expect(createListing(baseCreate)).rejects.toMatchObject({ url: '/auth/login' })
    expect(db.calls).toHaveLength(0)
  })

  it('inserts the listing as the current user, without the targeting-only fields', async () => {
    db.setUser(AUTHOR)
    listingCreated('listing-42')

    await expect(createListing(baseCreate)).rejects.toMatchObject({ url: '/listing/listing-42' })

    const [insert] = db.callsTo('listings', 'insert')
    expect(insert.payload).toEqual({
      title: 'Meditații Algebră',
      description: 'Pregătire examen',
      type: 'tutoring',
      price: 50,
      faculty_id: 'fac-1',
      institution_id: 'inst-1',
      author_id: AUTHOR.id,
    })
  })

  it('cannot be tricked into another author_id via the payload', async () => {
    db.setUser(AUTHOR)
    listingCreated()
    const forged = { ...baseCreate, author_id: OTHER.id } as typeof baseCreate

    await expect(createListing(forged)).rejects.toMatchObject({ url: '/listing/listing-1' })

    expect(db.callsTo('listings', 'insert')[0].payload).toMatchObject({ author_id: AUTHOR.id })
  })

  it('throws the database error and does not redirect when the insert fails', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'insert', { error: { message: 'new row violates row-level security policy' } })

    await expect(createListing(baseCreate)).rejects.toThrow('new row violates row-level security policy')
    expect(db.callsTo('listing_faculties')).toHaveLength(0)
  })

  it('throws when the insert returns no row (RLS hides it)', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'insert', { data: null })

    await expect(createListing(baseCreate)).rejects.toThrow('Listing created but ID not returned')
  })

  it('targets the selected faculties when targetAll is false', async () => {
    db.setUser(AUTHOR)
    listingCreated()

    await expect(
      createListing({ ...baseCreate, facultyIds: ['f1', 'f2'] }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })

    expect(db.callsTo('listing_faculties', 'insert')[0].payload).toEqual([
      { listing_id: 'listing-1', faculty_id: 'f1' },
      { listing_id: 'listing-1', faculty_id: 'f2' },
    ])
  })

  it('ignores faculty and specialization ids when targetAll is true', async () => {
    db.setUser(AUTHOR)
    listingCreated()

    await expect(
      createListing({
        ...baseCreate,
        targetAll: true,
        facultyIds: ['f1'],
        targetAllSpecializations: false,
        specializationIds: ['s1'],
      }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })

    expect(db.callsTo('listing_faculties')).toHaveLength(0)
    expect(db.callsTo('listing_specializations')).toHaveLength(0)
  })

  it('targets specializations only when targetAllSpecializations is false', async () => {
    db.setUser(AUTHOR)
    listingCreated()

    await expect(
      createListing({ ...baseCreate, targetAllSpecializations: true, specializationIds: ['s1'] }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })
    expect(db.callsTo('listing_specializations')).toHaveLength(0)

    await expect(
      createListing({ ...baseCreate, targetAllSpecializations: false, specializationIds: ['s1', 's2'] }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })
    expect(db.callsTo('listing_specializations', 'insert')[0].payload).toEqual([
      { listing_id: 'listing-1', specialization_id: 's1' },
      { listing_id: 'listing-1', specialization_id: 's2' },
    ])
  })

  it('creates the given timeslots for the new listing', async () => {
    db.setUser(AUTHOR)
    listingCreated()
    const slot = { starts_at: '2027-01-10T10:00:00Z', ends_at: '2027-01-10T11:00:00Z', max_participants: 3 }

    await expect(createListing({ ...baseCreate, timeslots: [slot] })).rejects.toMatchObject({
      url: '/listing/listing-1',
    })

    expect(db.callsTo('listing_timeslots', 'insert')[0].payload).toEqual([{ listing_id: 'listing-1', ...slot }])
  })

  it('does not touch listing_timeslots when no timeslots are given', async () => {
    db.setUser(AUTHOR)
    listingCreated()

    await expect(createListing({ ...baseCreate, timeslots: [] })).rejects.toMatchObject({
      url: '/listing/listing-1',
    })
    expect(db.callsTo('listing_timeslots')).toHaveLength(0)
  })
})

describe('updateListing', () => {
  it('redirects to login when logged out', async () => {
    await expect(updateListing('listing-1', baseUpdate)).rejects.toMatchObject({ url: '/auth/login' })
    expect(db.calls).toHaveLength(0)
  })

  it('rejects users who are not the author and changes nothing', async () => {
    db.setUser(OTHER)
    listingOwnedBy(AUTHOR.id)

    await expect(updateListing('listing-1', baseUpdate)).rejects.toThrow('Unauthorized')
    expect(db.calls.filter(c => c.op !== 'select')).toHaveLength(0)
  })

  it('rejects when the listing does not exist', async () => {
    db.setUser(AUTHOR)
    listingOwnedBy(null)

    await expect(updateListing('missing', baseUpdate)).rejects.toThrow('Unauthorized')
    expect(db.calls.filter(c => c.op !== 'select')).toHaveLength(0)
  })

  it('lets the author update only title, description and price', async () => {
    db.setUser(AUTHOR)
    listingOwnedBy(AUTHOR.id)

    await expect(updateListing('listing-1', baseUpdate)).rejects.toMatchObject({ url: '/listing/listing-1' })

    const [update] = db.callsTo('listings', 'update')
    expect(eqValue(update, 'id')).toBe('listing-1')
    expect(Object.keys(update.payload as object).sort()).toEqual(['description', 'price', 'title', 'updated_at'])
    expect(update.payload).toMatchObject({ title: 'Titlu nou', description: 'Descriere nouă', price: 80 })
  })

  it('replaces the previous faculty and specialization targeting', async () => {
    db.setUser(AUTHOR)
    listingOwnedBy(AUTHOR.id)

    await expect(
      updateListing('listing-1', {
        ...baseUpdate,
        facultyIds: ['f9'],
        targetAllSpecializations: false,
        specializationIds: ['s9'],
      }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })

    expect(eqValue(db.callsTo('listing_faculties', 'delete')[0], 'listing_id')).toBe('listing-1')
    expect(eqValue(db.callsTo('listing_specializations', 'delete')[0], 'listing_id')).toBe('listing-1')
    expect(db.callsTo('listing_faculties', 'insert')[0].payload).toEqual([
      { listing_id: 'listing-1', faculty_id: 'f9' },
    ])
    expect(db.callsTo('listing_specializations', 'insert')[0].payload).toEqual([
      { listing_id: 'listing-1', specialization_id: 's9' },
    ])
  })

  it('clears targeting without re-inserting when targetAll is true', async () => {
    db.setUser(AUTHOR)
    listingOwnedBy(AUTHOR.id)

    await expect(
      updateListing('listing-1', { ...baseUpdate, targetAll: true, facultyIds: ['f1'] }),
    ).rejects.toMatchObject({ url: '/listing/listing-1' })

    expect(db.callsTo('listing_faculties', 'delete')).toHaveLength(1)
    expect(db.callsTo('listing_faculties', 'insert')).toHaveLength(0)
  })
})

describe('deleteListing', () => {
  it('redirects to login when logged out', async () => {
    await expect(deleteListing('listing-1')).rejects.toMatchObject({ url: '/auth/login' })
    expect(db.rpcCalls).toHaveLength(0)
  })

  it('deletes through the delete_own_listing RPC and redirects to the profile', async () => {
    db.setUser(AUTHOR)

    await expect(deleteListing('listing-1')).rejects.toMatchObject({ url: '/profile' })
    expect(db.rpcCalls).toEqual([{ fn: 'delete_own_listing', args: { p_listing_id: 'listing-1' } }])
  })

  it('returns the RPC error (e.g. not the owner) instead of redirecting', async () => {
    db.setUser(OTHER)
    db.onRpc('delete_own_listing', { error: { message: 'not_owner' } })

    await expect(deleteListing('listing-1')).resolves.toEqual({ error: 'not_owner' })
  })
})

describe('createListing: errors after the listing is created', () => {
  const slot = { starts_at: '2027-01-10T10:00:00Z', ends_at: '2027-01-10T11:00:00Z', max_participants: 1 }

  const cases: Array<[string, Partial<Parameters<typeof createListing>[0]>]> = [
    ['listing_faculties', { facultyIds: ['f1'] }],
    ['listing_specializations', { targetAllSpecializations: false, specializationIds: ['s1'] }],
    ['listing_timeslots', { timeslots: [slot] }],
  ]

  it.each(cases)('throws instead of redirecting when the %s insert fails', async (table, extra) => {
    db.setUser(AUTHOR)
    listingCreated()
    db.on(table, 'insert', { error: { message: `${table} insert failed` } })

    const err = await createListing({ ...baseCreate, ...extra }).catch(e => e)
    expect(err).toBeInstanceOf(Error)
    expect(err).not.toHaveProperty('url')
    expect(err.message).toBe(`${table} insert failed`)
  })
})

describe('updateListing: database errors', () => {
  function asAuthor() {
    db.setUser(AUTHOR)
    listingOwnedBy(AUTHOR.id)
  }

  it('throws and leaves the targeting untouched when the listing update fails', async () => {
    asAuthor()
    db.on('listings', 'update', { error: { message: 'update failed' } })

    await expect(updateListing('listing-1', baseUpdate)).rejects.toThrow('update failed')
    expect(db.callsTo('listing_faculties')).toHaveLength(0)
    expect(db.callsTo('listing_specializations')).toHaveLength(0)
  })

  const cases: Array<[string, 'delete' | 'insert', Partial<typeof baseUpdate>]> = [
    ['listing_faculties', 'delete', {}],
    ['listing_specializations', 'delete', {}],
    ['listing_faculties', 'insert', { facultyIds: ['f1'] }],
    ['listing_specializations', 'insert', { targetAllSpecializations: false, specializationIds: ['s1'] }],
  ]

  it.each(cases)('throws instead of redirecting when the %s %s fails', async (table, op, extra) => {
    asAuthor()
    db.on(table, op, { error: { message: `${table} ${op} failed` } })

    const err = await updateListing('listing-1', { ...baseUpdate, ...extra }).catch(e => e)
    expect(err).toBeInstanceOf(Error)
    expect(err).not.toHaveProperty('url')
    expect(err.message).toBe(`${table} ${op} failed`)
  })
})

describe('updateListing: listings blocked by the admin', () => {
  it('lets the author edit a blocked listing', async () => {
    db.setUser(AUTHOR)
    db.on('listings', 'select', { data: { author_id: AUTHOR.id, blocked_by_admin: true } })

    await expect(updateListing('listing-1', baseUpdate)).rejects.toMatchObject({ url: '/listing/listing-1' })
    expect(db.callsTo('listings', 'update')).toHaveLength(1)
  })

  it('never writes blocked_by_admin or is_active, even if the client sends them', async () => {
    db.setUser(AUTHOR)
    listingOwnedBy(AUTHOR.id)
    const forged = { ...baseUpdate, blocked_by_admin: false, is_active: true } as typeof baseUpdate

    await expect(updateListing('listing-1', forged)).rejects.toMatchObject({ url: '/listing/listing-1' })

    const [update] = db.callsTo('listings', 'update')
    expect(update.payload).not.toHaveProperty('blocked_by_admin')
    expect(update.payload).not.toHaveProperty('is_active')
  })
})
