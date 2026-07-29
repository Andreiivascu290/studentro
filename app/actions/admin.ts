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

export async function toggleListing(listingId: string, isActive: boolean) {
  await assertAdmin()
  const admin = createAdminClient()
  await admin.from('listings').update({ is_active: !isActive }).eq('id', listingId)
  revalidatePath('/admin')
}

export async function toggleSuspendUser(userId: string, isSuspended: boolean) {
  await assertAdmin()
  const admin = createAdminClient()
  await admin.from('profiles').update({ is_suspended: !isSuspended }).eq('id', userId)
  revalidatePath('/admin')
}

export async function setVerification(userId: string, verificationType: 'none' | 'student' | 'alumni') {
  await assertAdmin()
  const admin = createAdminClient()
  await admin.from('profiles').update({ verification_type: verificationType }).eq('id', userId)
  revalidatePath('/admin')
}

export async function resolveReport(reportId: string, action: 'dismiss' | 'resolve') {
  await assertAdmin()
  const admin = createAdminClient()
  await admin
    .from('reports')
    .update({
      status: action === 'dismiss' ? 'dismissed' : 'resolved',
      resolved_at: new Date().toISOString(),
    })
    .eq('id', reportId)
  revalidatePath('/admin')
}

export async function resolveReportAndDeactivate(reportId: string, listingId: string) {
  await assertAdmin()
  const admin = createAdminClient()
  await Promise.all([
    admin.from('reports').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', reportId),
    admin.from('listings').update({ is_active: false }).eq('id', listingId),
  ])
  revalidatePath('/admin')
}

export async function resolveReportAndSuspend(reportId: string, userId: string) {
  await assertAdmin()
  const admin = createAdminClient()
  await Promise.all([
    admin.from('reports').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', reportId),
    admin.from('profiles').update({ is_suspended: true }).eq('id', userId),
  ])
  revalidatePath('/admin')
}
