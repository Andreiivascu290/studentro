/** Parses ADMIN_EMAILS: comma-separated, trimmed, lowercased, empty entries dropped. */
export function parseAdminEmails(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Whether the email belongs to an admin listed in ADMIN_EMAILS (case-insensitive).
 * Fails closed: if the variable is missing or empty, nobody is an admin.
 */
export function isAdminEmail(
  email: string | null | undefined,
  adminEmails: string | undefined = process.env.ADMIN_EMAILS,
): boolean {
  const normalized = email?.trim().toLowerCase()
  if (!normalized) return false
  return parseAdminEmails(adminEmails).includes(normalized)
}
