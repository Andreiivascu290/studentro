import { revalidatePath } from 'next/cache'
import { describe, expect, it } from 'vitest'
import {
  resolveReport,
  resolveReportAndDeactivate,
  resolveReportAndSuspend,
  setVerification,
  toggleListing,
  toggleSuspendUser,
} from '@/app/actions/admin'
import { adminDb, eqValue, serverDb } from '../helpers/supabase'

// Mirrors the hard-coded ADMIN_EMAIL in app/actions/admin.ts. To be replaced
// by an environment variable in a separate PR.
const ADMIN = { id: 'admin-1', email: 'andreiivascu2002@gmail.com' }

const actions: Array<[string, () => Promise<unknown>]> = [
  ['toggleListing', () => toggleListing('listing-1', true)],
  ['toggleSuspendUser', () => toggleSuspendUser('user-2', false)],
  ['setVerification', () => setVerification('user-2', 'student')],
  ['resolveReport', () => resolveReport('report-1', 'resolve')],
  ['resolveReportAndDeactivate', () => resolveReportAndDeactivate('report-1', 'listing-1')],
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

  it.each(actions)('%s rejects an email that only differs in case', async (_name, run) => {
    serverDb.setUser({ id: 'user-9', email: ADMIN.email.toUpperCase() })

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
  it('toggleListing flips is_active', async () => {
    serverDb.setUser(ADMIN)

    await toggleListing('listing-1', true)
    await toggleListing('listing-2', false)

    const [first, second] = adminDb.callsTo('listings', 'update')
    expect(first.payload).toEqual({ is_active: false })
    expect(eqValue(first, 'id')).toBe('listing-1')
    expect(second.payload).toEqual({ is_active: true })
    expect(eqValue(second, 'id')).toBe('listing-2')
  })

  it('toggleSuspendUser flips is_suspended', async () => {
    serverDb.setUser(ADMIN)

    await toggleSuspendUser('user-2', false)

    const [update] = adminDb.callsTo('profiles', 'update')
    expect(update.payload).toEqual({ is_suspended: true })
    expect(eqValue(update, 'id')).toBe('user-2')
  })

  it.each(['none', 'student', 'alumni'] as const)('setVerification stores "%s"', async type => {
    serverDb.setUser(ADMIN)

    await setVerification('user-2', type)

    const [update] = adminDb.callsTo('profiles', 'update')
    expect(update.payload).toEqual({ verification_type: type })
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

  it('resolveReportAndDeactivate resolves the report and deactivates the listing', async () => {
    serverDb.setUser(ADMIN)

    await resolveReportAndDeactivate('report-1', 'listing-1')

    const [report] = adminDb.callsTo('reports', 'update')
    const [listing] = adminDb.callsTo('listings', 'update')
    expect(report.payload).toMatchObject({ status: 'resolved' })
    expect(eqValue(report, 'id')).toBe('report-1')
    expect(listing.payload).toEqual({ is_active: false })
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

    await toggleListing('listing-1', true)

    expect(serverDb.calls).toHaveLength(0)
  })
})

describe('admin actions: database errors', () => {
  const dbError = { error: { message: 'permission denied for table' } }

  it.each([
    ['toggleListing', 'listings', () => toggleListing('listing-1', true)],
    ['toggleSuspendUser', 'profiles', () => toggleSuspendUser('user-2', false)],
    ['setVerification', 'profiles', () => setVerification('user-2', 'student')],
    ['resolveReport', 'reports', () => resolveReport('report-1', 'resolve')],
    ['resolveReportAndDeactivate (report)', 'reports', () => resolveReportAndDeactivate('report-1', 'listing-1')],
    ['resolveReportAndDeactivate (listing)', 'listings', () => resolveReportAndDeactivate('report-1', 'listing-1')],
    ['resolveReportAndSuspend (report)', 'reports', () => resolveReportAndSuspend('report-1', 'user-2')],
    ['resolveReportAndSuspend (profile)', 'profiles', () => resolveReportAndSuspend('report-1', 'user-2')],
  ] as const)('%s throws when the %s update fails and does not revalidate', async (_name, table, run) => {
    serverDb.setUser(ADMIN)
    adminDb.on(table, 'update', dbError)

    await expect(run()).rejects.toThrow('permission denied for table')
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
