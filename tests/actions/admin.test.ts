import { revalidatePath } from 'next/cache'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  resolveReport,
  resolveReportAndBlockListing,
  resolveReportAndSuspend,
  setVerification,
  toggleListingBlocked,
  toggleSuspendUser,
} from '@/app/actions/admin'
import { adminDb, eqValue, serverDb } from '../helpers/supabase'

// Admins come from the ADMIN_EMAILS environment variable (comma-separated).
const ADMIN = { id: 'admin-1', email: 'admin@example.com' }
const SECOND_ADMIN = { id: 'admin-2', email: 'second-admin@example.com' }

beforeEach(() => {
  vi.stubEnv('ADMIN_EMAILS', `${ADMIN.email}, ${SECOND_ADMIN.email}`)
})

const actions: Array<[string, () => Promise<unknown>]> = [
  ['toggleListingBlocked', () => toggleListingBlocked('listing-1', true)],
  ['toggleSuspendUser', () => toggleSuspendUser('user-2', false)],
  ['setVerification', () => setVerification('user-2', 'student')],
  ['resolveReport', () => resolveReport('report-1', 'resolve')],
  ['resolveReportAndBlockListing', () => resolveReportAndBlockListing('report-1', 'listing-1')],
  ['resolveReportAndSuspend', () => resolveReportAndSuspend('report-1', 'user-2')],
]

describe('admin actions: authorization', () => {
  it.each(actions)('%s rejects logged-out users without touching the database', async (_name, run) => {
    await expect(run()).rejects.toThrow('Unauthorized')
    expect(adminDb.calls).toHaveLength(0)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it.each(actions)('%s rejects a logged-in non-admin user', async (_name, run) => {
    serverDb.setUser({ id: 'user-9', email: 'student@example.com' })

    await expect(run()).rejects.toThrow('Unauthorized')
    expect(adminDb.calls).toHaveLength(0)
  })

  it.each(actions)('%s accepts an admin email in a different case', async (_name, run) => {
    serverDb.setUser({ id: 'admin-1', email: ADMIN.email.toUpperCase() })

    await run()
    expect(adminDb.calls.length).toBeGreaterThan(0)
  })

  it.each(actions)('%s accepts every email listed in ADMIN_EMAILS', async (_name, run) => {
    serverDb.setUser(SECOND_ADMIN)

    await run()
    expect(adminDb.calls.length).toBeGreaterThan(0)
  })

  it.each(actions)('%s fails closed when ADMIN_EMAILS is not set', async (_name, run) => {
    vi.stubEnv('ADMIN_EMAILS', undefined)
    serverDb.setUser(ADMIN)

    await expect(run()).rejects.toThrow('Unauthorized')
    expect(adminDb.calls).toHaveLength(0)
  })

  it.each(actions)('%s fails closed when ADMIN_EMAILS is empty', async (_name, run) => {
    vi.stubEnv('ADMIN_EMAILS', '')
    serverDb.setUser(ADMIN)

    await expect(run()).rejects.toThrow('Unauthorized')
    expect(adminDb.calls).toHaveLength(0)
  })

  it.each(actions)('%s rejects the previously hard-coded admin unless listed', async (_name, run) => {
    serverDb.setUser({ id: 'old-admin', email: 'old-admin@example.com' })

    await expect(run()).rejects.toThrow('Unauthorized')
    expect(adminDb.calls).toHaveLength(0)
  })

  it.each(actions)('%s is allowed for the admin and revalidates /admin', async (_name, run) => {
    serverDb.setUser(ADMIN)

    await run()
    expect(adminDb.calls.length).toBeGreaterThan(0)
    expect(revalidatePath).toHaveBeenCalledWith('/admin')
  })
})

describe('admin actions: effects', () => {
  it('toggleListingBlocked flips blocked_by_admin and leaves is_active to the author', async () => {
    serverDb.setUser(ADMIN)

    await toggleListingBlocked('listing-1', false)
    await toggleListingBlocked('listing-2', true)

    const [first, second] = adminDb.callsTo('listings', 'update')
    expect(first.payload).toEqual({ blocked_by_admin: true })
    expect(eqValue(first, 'id')).toBe('listing-1')
    expect(second.payload).toEqual({ blocked_by_admin: false })
    expect(eqValue(second, 'id')).toBe('listing-2')
  })

  it('toggleSuspendUser flips is_suspended', async () => {
    serverDb.setUser(ADMIN)

    await toggleSuspendUser('user-2', false)

    const [update] = adminDb.callsTo('profiles', 'update')
    expect(update.payload).toEqual({ is_suspended: true })
    expect(eqValue(update, 'id')).toBe('user-2')
  })

  it.each([
    ['student', 'verified'],
    ['alumni', 'verified'],
    ['none', 'unverified'],
  ] as const)('setVerification "%s" also sets verification_status "%s"', async (type, status) => {
    serverDb.setUser(ADMIN)

    await setVerification('user-2', type)

    const [update] = adminDb.callsTo('profiles', 'update')
    expect(update.payload).toEqual({ verification_type: type, verification_status: status })
    expect(eqValue(update, 'id')).toBe('user-2')
  })

  it.each([
    ['dismiss', 'dismissed'],
    ['resolve', 'resolved'],
  ] as const)('resolveReport "%s" sets status "%s" and resolved_at', async (action, status) => {
    serverDb.setUser(ADMIN)

    await resolveReport('report-1', action)

    const [update] = adminDb.callsTo('reports', 'update')
    expect(update.payload).toMatchObject({ status, resolved_at: expect.any(String) })
    expect(eqValue(update, 'id')).toBe('report-1')
  })

  it('resolveReportAndBlockListing resolves the report and blocks the listing', async () => {
    serverDb.setUser(ADMIN)

    await resolveReportAndBlockListing('report-1', 'listing-1')

    const [report] = adminDb.callsTo('reports', 'update')
    const [listing] = adminDb.callsTo('listings', 'update')
    expect(report.payload).toMatchObject({ status: 'resolved' })
    expect(eqValue(report, 'id')).toBe('report-1')
    expect(listing.payload).toEqual({ blocked_by_admin: true })
    expect(eqValue(listing, 'id')).toBe('listing-1')
  })

  it('resolveReportAndSuspend resolves the report and suspends the user', async () => {
    serverDb.setUser(ADMIN)

    await resolveReportAndSuspend('report-1', 'user-2')

    const [report] = adminDb.callsTo('reports', 'update')
    const [profile] = adminDb.callsTo('profiles', 'update')
    expect(report.payload).toMatchObject({ status: 'resolved' })
    expect(profile.payload).toEqual({ is_suspended: true })
    expect(eqValue(profile, 'id')).toBe('user-2')
  })

  it('uses the user-scoped client only to identify the caller', async () => {
    serverDb.setUser(ADMIN)

    await toggleListingBlocked('listing-1', true)

    expect(serverDb.calls).toHaveLength(0)
  })
})

describe('admin actions: database errors', () => {
  const dbError = { error: { message: 'permission denied for table' } }

  it.each([
    ['toggleListingBlocked', 'listings', () => toggleListingBlocked('listing-1', true)],
    ['toggleSuspendUser', 'profiles', () => toggleSuspendUser('user-2', false)],
    ['setVerification', 'profiles', () => setVerification('user-2', 'student')],
    ['resolveReport', 'reports', () => resolveReport('report-1', 'resolve')],
    ['resolveReportAndBlockListing (report)', 'reports', () => resolveReportAndBlockListing('report-1', 'listing-1')],
    ['resolveReportAndBlockListing (listing)', 'listings', () => resolveReportAndBlockListing('report-1', 'listing-1')],
    ['resolveReportAndSuspend (report)', 'reports', () => resolveReportAndSuspend('report-1', 'user-2')],
    ['resolveReportAndSuspend (profile)', 'profiles', () => resolveReportAndSuspend('report-1', 'user-2')],
  ] as const)('%s throws when the %s update fails and does not revalidate', async (_name, table, run) => {
    serverDb.setUser(ADMIN)
    adminDb.on(table, 'update', dbError)

    await expect(run()).rejects.toThrow('permission denied for table')
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
