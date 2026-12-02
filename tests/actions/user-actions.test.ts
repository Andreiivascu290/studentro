import { revalidatePath } from 'next/cache'
import { describe, expect, it } from 'vitest'
import { logout } from '@/app/actions/auth'
import { toggleFavorite } from '@/app/actions/favorites'
import { findOrCreateConversation } from '@/app/actions/messages'
import { completeOnboarding, updateProfile } from '@/app/actions/profile'
import { eqValue, serverDb as db } from '../helpers/supabase'

const USER = { id: 'user-1' }

describe('logout', () => {
  it('signs out and redirects to the home page', async () => {
    db.setUser(USER)

    await expect(logout()).rejects.toMatchObject({ url: '/' })
    expect(db.signOutCalls).toHaveLength(1)
  })
})

describe('toggleFavorite', () => {
  it('does nothing when logged out', async () => {
    await expect(toggleFavorite('listing-1')).resolves.toBeUndefined()
    expect(db.calls).toHaveLength(0)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('adds the listing to the current user favorites when not yet saved', async () => {
    db.setUser(USER)
    db.on('favorites', 'select', { data: null })

    await toggleFavorite('listing-1')

    const [lookup] = db.callsTo('favorites', 'select')
    expect(eqValue(lookup, 'user_id')).toBe(USER.id)
    expect(eqValue(lookup, 'listing_id')).toBe('listing-1')
    expect(db.callsTo('favorites', 'insert')[0].payload).toEqual({ user_id: USER.id, listing_id: 'listing-1' })
    expect(db.callsTo('favorites', 'delete')).toHaveLength(0)
  })

  it('removes the existing favorite by id when already saved', async () => {
    db.setUser(USER)
    db.on('favorites', 'select', { data: { id: 'fav-9' } })

    await toggleFavorite('listing-1')

    expect(eqValue(db.callsTo('favorites', 'delete')[0], 'id')).toBe('fav-9')
    expect(db.callsTo('favorites', 'insert')).toHaveLength(0)
  })

  it('revalidates the feed and favorites pages', async () => {
    db.setUser(USER)

    await toggleFavorite('listing-1')

    expect(revalidatePath).toHaveBeenCalledWith('/feed')
    expect(revalidatePath).toHaveBeenCalledWith('/favorites')
  })
})

describe('completeOnboarding', () => {
  const data = {
    mode: 'both' as const,
    institution_id: 'inst-1',
    faculty_id: 'fac-1',
    specialization_id: 'spec-1',
    year_of_study: 2,
    verification_type: 'student' as const,
  }

  it('redirects to login when logged out', async () => {
    await expect(completeOnboarding(data)).rejects.toMatchObject({ url: '/auth/login' })
    expect(db.calls).toHaveLength(0)
  })

  it("updates only the current user's profile and redirects to the feed", async () => {
    db.setUser(USER)

    await expect(completeOnboarding(data)).rejects.toMatchObject({ url: '/feed' })

    const [update] = db.callsTo('profiles', 'update')
    expect(update.payload).toEqual(data)
    expect(eqValue(update, 'id')).toBe(USER.id)
  })

  it('throws the database error and does not redirect', async () => {
    db.setUser(USER)
    db.on('profiles', 'update', { error: { message: 'year_of_study check violated' } })

    await expect(completeOnboarding(data)).rejects.toThrow('year_of_study check violated')
  })
})

describe('updateProfile', () => {
  const data = {
    full_name: 'Ana Pop',
    bio: null,
    mode: 'provider' as const,
    avatar_url: null,
    banner_color: 'blue',
    banner_url: null,
    institution_id: null,
    faculty_id: null,
    specialization_id: null,
    year_of_study: null,
  }

  it('redirects to login when logged out', async () => {
    await expect(updateProfile(data)).rejects.toMatchObject({ url: '/auth/login' })
    expect(db.calls).toHaveLength(0)
  })

  it("updates the current user's profile with updated_at and redirects to /profile", async () => {
    db.setUser(USER)

    await expect(updateProfile(data)).rejects.toMatchObject({ url: '/profile' })

    const [update] = db.callsTo('profiles', 'update')
    expect(eqValue(update, 'id')).toBe(USER.id)
    expect(update.payload).toMatchObject(data)
    expect(new Date((update.payload as { updated_at: string }).updated_at).toString()).not.toBe('Invalid Date')
  })

  it('throws the database error and does not redirect', async () => {
    db.setUser(USER)
    db.on('profiles', 'update', { error: { message: 'mode check violated' } })

    await expect(updateProfile(data)).rejects.toThrow('mode check violated')
  })
})

describe('findOrCreateConversation', () => {
  it('requires authentication', async () => {
    await expect(findOrCreateConversation('user-2')).rejects.toThrow('Trebuie să fii autentificat')
    expect(db.rpcCalls).toHaveLength(0)
  })

  it('calls the RPC with a null listing when none is given and returns the id', async () => {
    db.setUser(USER)
    db.onRpc('find_or_create_conversation', { data: 'conv-1' })

    await expect(findOrCreateConversation('user-2')).resolves.toBe('conv-1')
    expect(db.rpcCalls).toEqual([
      { fn: 'find_or_create_conversation', args: { p_other_user_id: 'user-2', p_listing_id: null } },
    ])
  })

  it('passes the listing id when given', async () => {
    db.setUser(USER)
    db.onRpc('find_or_create_conversation', { data: 'conv-2' })

    await expect(findOrCreateConversation('user-2', 'listing-1')).resolves.toBe('conv-2')
    expect(db.rpcCalls[0].args).toEqual({ p_other_user_id: 'user-2', p_listing_id: 'listing-1' })
  })

  it('throws the RPC error', async () => {
    db.setUser(USER)
    db.onRpc('find_or_create_conversation', { error: { message: 'boom' } })

    await expect(findOrCreateConversation('user-2')).rejects.toThrow('boom')
  })
})

describe('toggleFavorite: database errors', () => {
  it('throws and does not revalidate when adding fails', async () => {
    db.setUser(USER)
    db.on('favorites', 'select', { data: null })
    db.on('favorites', 'insert', { error: { message: 'insert failed' } })

    await expect(toggleFavorite('listing-1')).rejects.toThrow('insert failed')
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('throws and does not revalidate when removing fails', async () => {
    db.setUser(USER)
    db.on('favorites', 'select', { data: { id: 'fav-9' } })
    db.on('favorites', 'delete', { error: { message: 'delete failed' } })

    await expect(toggleFavorite('listing-1')).rejects.toThrow('delete failed')
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('throws when the lookup fails, without inserting or deleting', async () => {
    db.setUser(USER)
    db.on('favorites', 'select', { error: { message: 'lookup failed' } })

    await expect(toggleFavorite('listing-1')).rejects.toThrow('lookup failed')
    expect(db.callsTo('favorites', 'insert')).toHaveLength(0)
    expect(db.callsTo('favorites', 'delete')).toHaveLength(0)
  })
})

describe('completeOnboarding: verification_type', () => {
  const data = {
    mode: 'both' as const,
    institution_id: 'inst-1',
    faculty_id: 'fac-1',
    specialization_id: 'spec-1',
    year_of_study: 2,
    verification_type: 'alumni' as const,
  }

  it('lets an unverified user declare the type', async () => {
    db.setUser(USER)
    db.on('profiles', 'select', { data: { verification_status: 'unverified' } })

    await expect(completeOnboarding(data)).rejects.toMatchObject({ url: '/feed' })
    expect(db.callsTo('profiles', 'update')[0].payload).toMatchObject({ verification_type: 'alumni' })
  })

  it('does not overwrite the type of a profile the admin has verified', async () => {
    db.setUser(USER)
    db.on('profiles', 'select', { data: { verification_status: 'verified' } })

    await expect(completeOnboarding(data)).rejects.toMatchObject({ url: '/feed' })

    const [update] = db.callsTo('profiles', 'update')
    expect(update.payload).not.toHaveProperty('verification_type')
    expect(update.payload).toMatchObject({ institution_id: 'inst-1', faculty_id: 'fac-1' })
  })
})
