/**
 * True for the error Next.js uses to carry a redirect() out of a server
 * action. Client code that catches errors from an action must re-throw it so
 * the navigation still happens.
 */
export function isRedirectError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null || !('digest' in err)) return false
  const { digest } = err as { digest: unknown }
  return typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')
}
