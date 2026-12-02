import type { SupabaseClient } from '@supabase/supabase-js'

export const SUSPENDED_MESSAGE = 'Contul tău este suspendat.'

/**
 * Whether the user's account is suspended by the admin.
 *
 * Used by server actions to refuse writes with a clear message. The rule itself
 * is enforced by RLS in the database (see supabase/migrations); this check only
 * gives a friendlier error, so a failed lookup is treated as "not suspended".
 */
export async function isSuspended(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await supabase.from('profiles').select('is_suspended').eq('id', userId).maybeSingle()
  return data?.is_suspended === true
}
