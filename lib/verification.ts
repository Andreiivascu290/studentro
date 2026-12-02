export type VerificationType = 'none' | 'student' | 'alumni'

/**
 * Profile badge. The type is self-declared at onboarding; only the admin sets
 * verification_status = 'verified', so only then does the badge say "verificat".
 */
export function verificationBadge(
  type: string | null | undefined,
  status: string | null | undefined,
): { label: string; verified: boolean } | null {
  if (type !== 'student' && type !== 'alumni') return null
  const verified = status === 'verified'
  const base = type === 'student' ? 'Student' : 'Absolvent'
  return { label: verified ? `${base} verificat` : base, verified }
}
