'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const ADMIN_EMAIL = 'andreiivascu2002@gmail.com'

async function assertAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.email !== ADMIN_EMAIL) throw new Error('Unauthorized')
}

/** Throws the first database error among the given query results. */
function throwIfError(...results: Array<{ error: { message: string } | null }>) {
  const failed = results.find(r => r.error)
  if (failed?.error) throw new Error(failed.error.message)
}

// Blocking is separate from is_active (which belongs to the author): a blocked
// listing is hidden by RLS whatever its is_active value.
export async function toggleListingBlocked(listingId: string, isBlocked: boolean) {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(await admin.from('listings').update({ blocked_by_admin: !isBlocked }).eq('id', listingId))
  revalidatePath('/admin')
}

export async function toggleSuspendUser(userId: string, isSuspended: boolean) {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(await admin.from('profiles').update({ is_suspended: !isSuspended }).eq('id', userId))
  revalidatePath('/admin')
}

export async function setVerification(userId: string, verificationType: 'none' | 'student' | 'alumni') {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(
    await admin
      .from('profiles')
      .update({
        verification_type: verificationType,
        verification_status: verificationType === 'none' ? 'unverified' : 'verified',
      })
      .eq('id', userId),
  )
  revalidatePath('/admin')
}

export async function resolveReport(reportId: string, action: 'dismiss' | 'resolve') {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(
    await admin
      .from('reports')
      .update({
        status: action === 'dismiss' ? 'dismissed' : 'resolved',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', reportId),
  )
  revalidatePath('/admin')
}

// Note: the two updates below are not atomic. If one fails the other may
// already be applied; the error is reported to the admin either way.
export async function resolveReportAndBlockListing(reportId: string, listingId: string) {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(
    ...(await Promise.all([
      admin.from('reports').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', reportId),
      admin.from('listings').update({ blocked_by_admin: true }).eq('id', listingId),
    ])),
  )
  revalidatePath('/admin')
}

export async function resolveReportAndSuspend(reportId: string, userId: string) {
  await assertAdmin()
  const admin = createAdminClient()
  throwIfError(
    ...(await Promise.all([
      admin.from('reports').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', reportId),
      admin.from('profiles').update({ is_suspended: true }).eq('id', userId),
    ])),
  )
  revalidatePath('/admin')
}
